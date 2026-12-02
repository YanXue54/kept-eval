'use strict';
/**
 * Layer A Standalone Local Memory Store & Retriever (Zero Proprietary Core, Zero npm Dependencies)
 *
 * Provides a complete, drop-in, runnable personal memory engine built solely from textbook open
 * algorithms + published Layer A ARVB (Algorithm 1):
 *   - Flat JSONL local persistence (no external vector/graph database daemon required)
 *   - Textbook bilingual Okapi BM25 (k1 = 1.5, b = 0.75) turn-level retriever ($0 offline)
 *   - High-Spec Dense Session RAG (cosine similarity over top-K sessions with local vector cache;
 *     plug-and-play with SiliconFlow BAAI/bge-m3, Ollama local bge-m3, OpenAI, or any custom embedFn)
 *   - Automatic offline BM25 fallback when no embedding provider is configured
 *
 * Boundary Notice:
 *   This is 100% open Layer A code (ZERO imports from closed-source Kept Layer B desktop core).
 *   For verified benchmarks, see Table 7 of the manuscript:
 *     - Okapi BM25 + ARVB:          81.50% on LongMemEval_S (n=400, DeepSeek-Flash)
 *     - Dense BAAI/bge-m3 + ARVB:   83.25% pure ARVB / 85.50% w/ exploratory pres. (DeepSeek-Flash)
 *                                   75.00% pure ARVB (Zhipu GLM-4.5-Air)
 *
 * License: PolyForm Noncommercial 1.0.0 (Non-Commercial Research & Personal Non-Commercial Use Only / 严禁商用).
 * Commercial use requires prior written authorization from Guangjin Zhang (yxue96753@gmail.com).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  runARVB,
  flattenDenseSessions,
  computeCorpusStats
} = require('./arvb_engine.js');

function tokenizeBilingual(text) {
  const s = String(text || '').toLowerCase();
  const latin = s.match(/[a-z0-9_'-]{2,}/g) || [];
  const cjkChars = s.match(/[\u4e00-\u9fff]/g) || [];
  const cjkBigrams = [];
  for (let i = 0; i < cjkChars.length - 1; i++) {
    cjkBigrams.push(cjkChars[i] + cjkChars[i + 1]);
  }
  return [...latin, ...cjkChars, ...cjkBigrams];
}

function dotCosine(a, b) {
  if (!a || !b || a.length !== b.length || a.length === 0) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > 0 ? dot / denom : 0;
}

function hashText(text) {
  return crypto.createHash('sha1').update(String(text || '')).digest('hex').slice(0, 16);
}

/**
 * Built-in zero-dependency OpenAI-compatible embedding client.
 * Works out of the box with:
 *   - SiliconFlow BAAI/bge-m3:  { baseUrl: 'https://api.siliconflow.cn/v1', apiKey, model: 'BAAI/bge-m3' }
 *   - Ollama local bge-m3:      { baseUrl: 'http://127.0.0.1:11434/v1', apiKey: 'ollama', model: 'bge-m3' }
 *   - OpenAI embeddings:        { baseUrl: 'https://api.openai.com/v1', apiKey, model: 'text-embedding-3-small' }
 */
function createOpenAIEmbedder({ baseUrl = 'https://api.siliconflow.cn/v1', apiKey = '', model = 'BAAI/bge-m3', timeoutMs = 30000 } = {}) {
  const url = `${String(baseUrl).replace(/\/+$/, '')}/embeddings`;
  return async function embedTexts(texts) {
    const inputs = (Array.isArray(texts) ? texts : [texts]).map(t => String(t || '').slice(0, 8000));
    if (!inputs.length) return [];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, input: inputs }),
        signal: ctrl.signal
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`Embedding HTTP ${res.status}: ${body.slice(0, 200)}`);
      }
      const data = await res.json();
      const sorted = (data.data || []).slice().sort((a, b) => (a.index || 0) - (b.index || 0));
      return sorted.map(row => row.embedding);
    } finally {
      clearTimeout(timer);
    }
  };
}

class LocalMemoryEngine {
  /**
   * @param {object} [opts]
   * @param {string} [opts.storePath]      Optional flat JSONL file path for local persistence
   * @param {string} [opts.vectorCachePath] Optional local JSON file caching session embeddings
   * @param {Function} [opts.embedFn]      Optional async (texts: string[]) => number[][]
   * @param {object} [opts.embeddingConfig] Optional { baseUrl, apiKey, model } for OpenAI-compatible /v1/embeddings
   * @param {number} [opts.bm25K1]         Default 1.5
   * @param {number} [opts.bm25B]          Default 0.75
   */
  constructor(opts = {}) {
    this.storePath = opts.storePath || null;
    this.vectorCachePath = opts.vectorCachePath || (this.storePath ? `${this.storePath}.vecs.json` : null);
    this.bm25K1 = opts.bm25K1 ?? 1.5;
    this.bm25B = opts.bm25B ?? 0.75;
    this.embedFn = typeof opts.embedFn === 'function'
      ? opts.embedFn
      : (opts.embeddingConfig ? createOpenAIEmbedder(opts.embeddingConfig) : null);

    this.sessions = [];        // [{ sessionId, date, turns: [{ role, text, date }] }]
    this.vectorCache = new Map(); // textHash -> number[]

    if (this.storePath && fs.existsSync(this.storePath)) {
      this.load();
    }
    if (this.vectorCachePath && fs.existsSync(this.vectorCachePath)) {
      this._loadVectorCache();
    }
  }

  /**
   * Append a single dialogue turn to an existing or new session.
   */
  addTurn({ sessionId = 'default', date = null, role, text }) {
    const cleanText = String(text ?? '').trim();
    if (!cleanText) return;
    let sess = this.sessions.find(s => s.sessionId === sessionId);
    if (!sess) {
      sess = { sessionId, date: date || new Date().toISOString().slice(0, 10), turns: [] };
      this.sessions.push(sess);
    }
    sess.turns.push({ role: String(role || 'user').toLowerCase(), text: cleanText, date: date || sess.date });
    if (this.storePath) this.save();
  }

  /**
   * Add a full multi-turn conversation session.
   */
  addSession({ sessionId, date = null, turns = [] }) {
    const id = sessionId || `sess_${this.sessions.length + 1}`;
    const d = date || new Date().toISOString().slice(0, 10);
    const cleanTurns = (turns || [])
      .map(t => ({
        role: String(t.role || 'user').toLowerCase(),
        text: String(t.text ?? t.content ?? '').trim(),
        date: t.date || d
      }))
      .filter(t => t.text.length > 0);
    if (!cleanTurns.length) return;
    const existing = this.sessions.findIndex(s => s.sessionId === id);
    const record = { sessionId: id, date: d, turns: cleanTurns };
    if (existing >= 0) this.sessions[existing] = record;
    else this.sessions.push(record);
    if (this.storePath) this.save();
  }

  getAllTurns() {
    const out = [];
    this.sessions.forEach((s, sIdx) => {
      s.turns.forEach((t, tIdx) => {
        out.push({
          sessionId: s.sessionId,
          sessionRank: sIdx,
          turnIdx: tIdx,
          date: t.date || s.date,
          role: t.role,
          text: t.text
        });
      });
    });
    return out;
  }

  getCorpusStats() {
    return computeCorpusStats(this.getAllTurns());
  }

  /**
   * Persist all sessions to flat JSONL on disk (one session JSON per line).
   */
  save(filePath = this.storePath) {
    if (!filePath) return;
    fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
    const content = this.sessions.map(s => JSON.stringify(s)).join('\n') + (this.sessions.length ? '\n' : '');
    fs.writeFileSync(filePath, content, 'utf8');
  }

  /**
   * Load sessions from flat JSONL on disk.
   */
  load(filePath = this.storePath) {
    if (!filePath || !fs.existsSync(filePath)) return;
    const raw = fs.readFileSync(filePath, 'utf8').trim();
    this.sessions = raw ? raw.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)) : [];
  }

  _loadVectorCache() {
    try {
      const obj = JSON.parse(fs.readFileSync(this.vectorCachePath, 'utf8'));
      this.vectorCache = new Map(Object.entries(obj || {}));
    } catch {
      this.vectorCache = new Map();
    }
  }

  _saveVectorCache() {
    if (!this.vectorCachePath) return;
    fs.mkdirSync(path.dirname(path.resolve(this.vectorCachePath)), { recursive: true });
    const obj = Object.fromEntries(this.vectorCache.entries());
    fs.writeFileSync(this.vectorCachePath, JSON.stringify(obj), 'utf8');
  }

  /**
   * Textbook Okapi BM25 (k1 = 1.5, b = 0.75) turn-level retrieval — 100% offline, $0 API calls.
   */
  searchBM25(query, { topK = 50 } = {}) {
    const turns = this.getAllTurns();
    if (!turns.length) return [];
    const qTokens = tokenizeBilingual(query);
    if (!qTokens.length) return turns.slice(0, topK).map((t, i) => ({ ...t, score: 1 / (i + 1) }));

    const docs = turns.map(t => {
      const toks = tokenizeBilingual(t.text);
      const tf = new Map();
      for (const w of toks) tf.set(w, (tf.get(w) || 0) + 1);
      return { turn: t, len: toks.length, tf };
    });

    const N = docs.length;
    const avgdl = docs.reduce((s, d) => s + d.len, 0) / Math.max(N, 1);
    const df = new Map();
    const uniqQ = [...new Set(qTokens)];
    for (const w of uniqQ) {
      let c = 0;
      for (const d of docs) if (d.tf.has(w)) c++;
      df.set(w, c);
    }

    const k1 = this.bm25K1;
    const b = this.bm25B;
    const scored = docs.map((d, idx) => {
      let score = 0;
      for (const w of uniqQ) {
        const f = d.tf.get(w) || 0;
        if (!f) continue;
        const nq = df.get(w) || 0;
        const idf = Math.log(1 + (N - nq + 0.5) / (nq + 0.5));
        score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (d.len / Math.max(avgdl, 1)))));
      }
      return { ...d.turn, score, _idx: idx };
    });

    scored.sort((a, b2) => (b2.score - a.score) || (a._idx - b2._idx));
    return scored.slice(0, topK).map(({ _idx, ...rest }) => rest);
  }

  /**
   * High-Spec Session-Level Dense Vector RAG (matches Table 7 BAAI/bge-m3 protocol).
   * Automatically caches session embeddings in memory (and on disk if vectorCachePath is set).
   */
  async searchDenseSessions(query, { topKSessions = 10, maxSessionChars = 6000 } = {}) {
    if (!this.embedFn) {
      throw new Error('No embedFn or embeddingConfig provided. Pass embeddingConfig (e.g., BAAI/bge-m3) or use searchBM25().');
    }
    if (!this.sessions.length) return [];

    // 1. Build session representations & embed only uncached sessions
    const sessionDocs = this.sessions.map(s => {
      const joined = s.turns.map(t => `${t.role}: ${t.text}`).join('\n').slice(0, maxSessionChars);
      return { session: s, text: joined, hash: hashText(joined) };
    });

    const missing = sessionDocs.filter(d => !this.vectorCache.has(d.hash));
    if (missing.length) {
      const BATCH = 16;
      for (let i = 0; i < missing.length; i += BATCH) {
        const chunk = missing.slice(i, i + BATCH);
        const vecs = await this.embedFn(chunk.map(c => c.text));
        chunk.forEach((c, idx) => {
          if (vecs[idx]) this.vectorCache.set(c.hash, vecs[idx]);
        });
      }
      this._saveVectorCache();
    }

    // 2. Embed query and rank sessions by cosine similarity
    const [qVec] = await this.embedFn([String(query || '')]);
    const ranked = sessionDocs.map(d => ({
      sessionId: d.session.sessionId,
      date: d.session.date,
      turns: d.session.turns,
      score: dotCosine(qVec, this.vectorCache.get(d.hash))
    }));
    ranked.sort((a, b) => b.score - a.score);
    return ranked.slice(0, topKSessions);
  }

  /**
   * Unified End-to-End Recall: automatically uses Dense Session RAG if embedder is configured
   * (High-Spec mode: 83.25%–85.50% LME), or falls back seamlessly to offline Okapi BM25 (81.50% LME),
   * then applies strict hard-budget ARVB conditioning.
   */
  async recall(query, opts = {}) {
    const corpusStats = this.getCorpusStats();
    const preferDense = opts.retriever !== 'bm25' && Boolean(this.embedFn);

    let candidates = [];
    let retrieverUsed = 'bm25';
    let denseFallbackWarning = null;

    if (preferDense) {
      try {
        const topSess = await this.searchDenseSessions(query, {
          topKSessions: opts.topKSessions || 10
        });
        candidates = flattenDenseSessions(topSess);
        retrieverUsed = 'dense';
      } catch (err) {
        // Resilient automatic fallback to offline BM25 if embedding endpoint is unreachable
        candidates = this.searchBM25(query, { topK: opts.topK || 50 });
        retrieverUsed = 'bm25';
        denseFallbackWarning = `Dense embedding unavailable (${err.message}); automatically fell back to offline Okapi BM25.`;
      }
    } else {
      candidates = this.searchBM25(query, { topK: opts.topK || 50 });
      retrieverUsed = 'bm25';
    }

    const conditioned = runARVB(candidates, query, {
      ...opts,
      retrieverType: retrieverUsed,
      corpusStats
    });

    conditioned.meta.retrieverUsed = retrieverUsed;
    conditioned.meta.totalSessionsStored = this.sessions.length;
    if (denseFallbackWarning) conditioned.meta.warnings.unshift(denseFallbackWarning);
    return conditioned;
  }
}

module.exports = {
  LocalMemoryEngine,
  createOpenAIEmbedder,
  tokenizeBilingual,
  dotCosine
};
