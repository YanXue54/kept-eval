#!/usr/bin/env node
'use strict';
/**
 * Standalone 100% Open-Source Dense Retriever Plug-In Benchmark (BAAI/bge-m3, ZERO Kept Core Imports)
 *
 * Implements textbook Session-Level Dense RAG (matching the official LongMemEval dense retrieval protocol)
 * using SiliconFlow `BAAI/bge-m3` embeddings + cosine similarity over all sessions in each history,
 * then applies the EXACT SAME 0 ms conditioning layer to the dense-retrieved turns:
 *   Arm 1: dense_raw       — Unpack raw turns from top-K BGE-M3 sessions up to maxTokens=3600
 *   Arm 2: dense_arvb      — Same top-K BGE-M3 sessions + 0 ms ARVB (role-asymmetric focused windowing)
 *   Arm 3: dense_arvb_pres — Same top-K BGE-M3 sessions + 0 ms ARVB + standalone presentation.js (P2/P3/P4/P5)
 *
 * Uses ONLY Node built-ins + standalone `app/lib/presentation.js` (ZERO imports from quad_memory/ultra/vault/memory/vector).
 */
process.env.KEPT_DATE_TZ = 'UTC';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const EVAL_ROOT = path.resolve(__dirname, '..');
const PROJECT_ROOT = path.resolve(EVAL_ROOT, '..');
const PRES_CANDIDATES = [
  path.join(__dirname, '..', 'presentation.js'),
  path.join(PROJECT_ROOT, 'app', 'lib', 'presentation.js')
];
const PRES = require(PRES_CANDIDATES.find(p => fs.existsSync(p)) || PRES_CANDIDATES[1]);

const SPLIT_FILE = path.join(EVAL_ROOT, 'splits', 'disjoint_split_seed20261202.json');
const LME_DATA_PATH = path.join(EVAL_ROOT, 'data', 'longmemeval_s_cleaned.json');
const OUT_ROOT = path.join(EVAL_ROOT, 'results_r1');
const CACHE_DIR = path.join(OUT_ROOT, '_dense_bge_m3_cache');

const DS_BASE = 'https://api.deepseek.com';
const SF_BASE = 'https://api.siliconflow.cn/v1';
const EMBED_MODEL = 'BAAI/bge-m3';
const JUDGE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';
const DS_FLASH_OFFPEAK = { cached_input: 0.02, uncached_input: 1.00, output: 4.00 };

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function loadKeys() {
  const secPath = path.join(process.env.APPDATA || '', 'yanghua', 'secret.json');
  const sec = fs.existsSync(secPath) ? JSON.parse(fs.readFileSync(secPath, 'utf8')) : {};
  const dec = v => String(v || '').startsWith('enc:1:')
    ? Buffer.from(String(v).slice(6), 'base64').toString('utf8')
    : String(v || '');
  return {
    dsKey: process.env.DEEPSEEK_API_KEY || dec(sec.apiKey),
    sfKey: process.env.SILICONFLOW_API_KEY || dec(sec.embedApiKey)
  };
}

function parseIsoDateLoose(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  let m = s.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return '';
}

function sha1(s) { return crypto.createHash('sha1').update(String(s || '')).digest('hex'); }

function normalizeVec(arr) {
  let norm = 0;
  for (let i = 0; i < arr.length; i++) norm += arr[i] * arr[i];
  norm = Math.sqrt(norm) || 1;
  const out = new Float32Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i] / norm;
  return out;
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

async function embedBatch(sfKey, texts) {
  let delay = 1500;
  for (let a = 0; a < 28; a++) {
    try {
      const resp = await fetch(`${SF_BASE}/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sfKey}` },
        body: JSON.stringify({ model: EMBED_MODEL, input: texts, encoding_format: 'float' }),
        signal: AbortSignal.timeout(60000)
      });
      if (resp.status === 429 || resp.status >= 500) throw new Error('RETRY_' + resp.status);
      if (!resp.ok) {
        const err = await resp.text().catch(() => '');
        throw new Error(`HTTP_${resp.status}: ${err.slice(0, 180)}`);
      }
      const j = await resp.json();
      const sorted = (j.data || []).sort((x, y) => x.index - y.index);
      if (sorted.length !== texts.length) throw new Error('EMBED_LEN_MISMATCH');
      return sorted.map(d => normalizeVec(d.embedding));
    } catch (e) {
      if (a === 27) throw e;
      await sleep(delay + Math.random() * 1000);
      delay = Math.min(35000, Math.round(delay * 1.45));
    }
  }
}

async function callLLM(baseUrl, apiKey, model, messages, opts) {
  const o = opts || {};
  let delay = 900;
  for (let a = 0; a < 20; a++) {
    try {
      const body = { model, messages, max_tokens: o.maxTokens || 2048 };
      if (o.temperature != null) body.temperature = o.temperature;
      if (o.reasoningEffort) body.reasoning_effort = o.reasoningEffort;
      const resp = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120000)
      });
      if (resp.status === 429 || resp.status >= 500) throw new Error('RETRY_' + resp.status);
      if (!resp.ok) throw new Error('HTTP_' + resp.status);
      const j = await resp.json();
      const msg = j?.choices?.[0]?.message || {};
      return { content: String(msg.content || '').trim(), usage: j?.usage || {} };
    } catch (e) {
      if (a === 19) throw e;
      await sleep(delay + Math.random() * 500);
      delay = Math.min(25000, Math.round(delay * 1.5));
    }
  }
}

async function runPool(items, conc, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(conc, items.length) }, async () => {
    while (true) { const k = i++; if (k >= items.length) break; await fn(items[k], k); }
  }));
}

function wilsonCI95(ok, n) {
  if (!n) return [0, 0];
  const z = 1.959963984540054, p = ok / n, z2 = z * z, d = 1 + z2 / n;
  const c = (p + z2 / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / d;
  return [+(Math.max(0, c - h)).toFixed(4), +(Math.min(1, c + h)).toFixed(4)];
}
function erfc(x) {
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
function mcnemarExact(aMap, bMap) {
  let b = 0, c = 0, bothOk = 0, bothFail = 0;
  for (const [id, okA] of aMap.entries()) {
    const okB = !!bMap.get(id);
    if (!okA && okB) b++;
    else if (okA && !okB) c++;
    else if (okA && okB) bothOk++;
    else bothFail++;
  }
  const disc = b + c;
  const chi2 = disc > 0 ? Math.pow(Math.max(0, Math.abs(b - c) - 1), 2) / disc : 0;
  const p = disc > 0 ? erfc(Math.sqrt(chi2 / 2)) : 1.0;
  return { b_rescued: b, c_regressed: c, net: b - c, both_ok: bothOk, both_fail: bothFail, chi2_cc: +chi2.toFixed(4), p_approx: +p.toFixed(6) };
}

function buildReaderPrompt(question, context, refIso) {
  const sys = [
    'You are answering a question about a user\'s past conversations using ONLY the Retrieved Context provided below.',
    '1) Pay close attention to explicit dates, precomputed calendar intervals, and counting ledgers if provided.',
    '2) If facts changed over time, report the most recent state unless explicitly asked about an earlier state.',
    '3) If the context genuinely lacks the answer or contradicts the question premise, reply ONLY: "I don\'t have enough information in my memory to answer that."',
    '4) If asked for personalized recommendations/advice, actively tailor your answer using the user\'s known preferences in the context.',
    'Output ONLY the concise, direct final answer (1-2 sentences).'
  ].join('\n');
  const qDate = refIso ? `\nQuestion Date: ${refIso}` : '';
  return [
    { role: 'system', content: sys },
    { role: 'user', content: `${context}${qDate}\n\nQuestion: ${question}\nFinal Answer:` }
  ];
}

function buildJudgePrompt(task, pred) {
  if (task.unanswerable) {
    return [
      { role: 'system', content: 'You are a strict evaluation judge. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Unanswerable Question: ${task.question}\nModel Response: ${pred}\n\nDoes the model correctly abstain or state it does not have enough information without fabricating an answer? Answer yes or no only:` }
    ];
  }
  if (task.question_type === 'temporal-reasoning') {
    return [
      { role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Question: ${task.question}\nCorrect Answer: ${task.gold_answer}\nModel Response: ${pred}\n\nAllow off-by-one errors for day/week/month counts and equivalent date formats. Is the response correct? Answer yes or no only:` }
    ];
  }
  if (task.question_type === 'knowledge-update') {
    return [
      { role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Question: ${task.question}\nCorrect Answer: ${task.gold_answer}\nModel Response: ${pred}\n\nIf the response includes earlier info alongside the correct updated answer, answer yes. Is the response correct? Answer yes or no only:` }
    ];
  }
  if (task.question_type === 'single-session-preference') {
    return [
      { role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Question: ${task.question}\nRubric: ${task.gold_answer}\nModel Response: ${pred}\n\nDoes the response accurately recall and apply the user's relevant personal preference from the rubric? Answer yes or no only:` }
    ];
  }
  return [
    { role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
    { role: 'user', content: `Question: ${task.question}\nCorrect Answer: ${task.gold_answer}\nModel Response: ${pred}\n\nAnswer yes if the response contains or is equivalent to the correct answer. Answer yes or no only:` }
  ];
}

function computeRoleStats(sessions) {
  let uN = 0, uC = 0, aN = 0, aC = 0;
  for (const s of sessions) {
    for (const t of s.turns) {
      const cl = String(t.text || '').length;
      if (t.role === 'assistant') { aN++; aC += cl; }
      else { uN++; uC += cl; }
    }
  }
  const uAvg = uN ? uC / uN : 0;
  const aAvg = aN ? aC / aN : 0;
  return {
    userAvgChars: Math.round(uAvg),
    asstAvgChars: Math.round(aAvg),
    ratio: uAvg > 0 ? +(aAvg / uAvg).toFixed(2) : 0,
    isAsymmetricAssistant: Boolean(aN >= 8 && uN >= 8 && aAvg >= 550 && uAvg > 0 && (aAvg / uAvg) >= 2.0)
  };
}

function assembleDenseContext(topSessions, roleStats, query, refIso, arm, maxTokens, pureDense) {
  const budget = maxTokens || 3600;
  const qCore = new Set(PRES.extractCoreQueryTokens(query));
  const isAsstRecallQ = /(assistant|recommend|suggest|advice|tips\b|recipe|wrote|explained|you\s+(?:said|told|gave|recommended|suggested|listed|mentioned)|list\s+of|what\s+did\s+you)/i.test(query);
  const useArvb = (arm === 'dense_arvb' || arm === 'dense_arvb_pres') && roleStats.isAsymmetricAssistant && !isAsstRecallQ;
  const usePres = arm === 'dense_arvb_pres';
  const refMs = refIso ? Date.parse(refIso + 'T00:00:00Z') : 0;

  // Flatten top-K dense-retrieved sessions into turn candidates preserving dense cosine score
  const candidates = [];
  topSessions.forEach((s, sRank) => {
    s.turns.forEach((t, tIdx) => {
      const low = String(t.text || '').toLowerCase();
      let qHit = 0;
      if (!pureDense) {
        for (const kw of qCore) if (low.includes(kw)) qHit++;
      }
      candidates.push({
        date: s.date,
        role: t.role,
        text: t.text,
        score: s.score,
        sRank,
        tIdx,
        qHit
      });
    });
  });

  // Order candidates:
  // - dense_raw: pure dense session rank order (within session, chronological turn order) — textbook Dense RAG!
  // - dense_arvb / dense_arvb_pres: role-asymmetric priority using non-negative boost s + (alpha - 1)|s|
  let ordered = candidates.slice();
  if (useArvb) {
    ordered.sort((a, b) => {
      const ba = a.role === 'user' ? a.score + 0.15 * Math.abs(a.score) : a.score;
      const bb = b.role === 'user' ? b.score + 0.15 * Math.abs(b.score) : b.score;
      const sa = ba + Math.min(0.12, a.qHit * 0.03);
      const sb = bb + Math.min(0.12, b.qHit * 0.03);
      return sb - sa || a.sRank - b.sRank || a.tIdx - b.tIdx;
    });
  }

  // Standalone presentation.js tail (P2 + P3 + P4)
  const tailBlocks = [];
  if (usePres) {
    const presItems = ordered.slice(0, 32).map(h => ({
      date: h.date,
      text: h.text,
      score: h.score,
      source: 'vault'
    }));
    if (PRES.TEMPORAL_INTERVAL_RE.test(query)) {
      const mRes = PRES.compilePairwiseCalendarMath(query, presItems, refMs, { force: true, maxEvents: 6, maxPairs: 10 });
      if (mRes.text) tailBlocks.push(mRes.text);
    }
    const isPrefQ = /(recommend|suggest|advice|tips\b|gift\b|ideas?\b|prefer|favorite)/i.test(query) && !PRES.TEMPORAL_INTERVAL_RE.test(query);
    const isPureDur = PRES.TEMPORAL_INTERVAL_RE.test(query) && !/(order\s+of|chronological|earliest\s+to\s+latest|which\s+.+\s+(?:first|earlier|later|before|after)|in\s+total|total)/i.test(query);
    if (!isPrefQ && !isPureDur && PRES.COUNTING_ENUM_RE.test(query)) {
      const lRes = PRES.compileCountingLedger(query, presItems, { force: true, maxRows: 12, maxRowChars: 115, maxTokens: 400 });
      if (lRes.text) tailBlocks.push(lRes.text);
    }
    const gRes = PRES.buildAttributionAndIntentGuard(query, presItems, {
      isPreferenceQ: isPrefQ,
      isOpenInferQ: false,
      hasUserContext: presItems.length > 0
    });
    if (gRes.attributionAlert) tailBlocks.push(gRes.attributionAlert);
    else if (gRes.intentNotes && gRes.intentNotes.length) tailBlocks.push(gRes.intentNotes.join('\n'));
  }

  // Strict Hard-Budget Contract: deduct fixed header + tail overhead FIRST; enforce cap on item 0 too!
  const header = 'Retrieved Conversation Turns (Dense BGE-M3):\n';
  let tailText = tailBlocks.join('\n\n');
  const maxTailTok = Math.floor(budget * 0.22);
  if (tailText && PRES.estimateTokens(tailText) > maxTailTok) {
    tailText = tailText.slice(0, Math.max(80, Math.floor(maxTailTok * 3.4)));
  }
  const overheadTok = PRES.estimateTokens(header) + (tailText ? PRES.estimateTokens('\n\n' + tailText) : 0);
  const bodyBudget = Math.max(0, budget - overheadTok);

  const lines = [];
  let usedTok = 0;
  for (const h of ordered) {
    let body = String(h.text || '').replace(/\s+/g, ' ').trim();
    if (useArvb && h.role === 'assistant' && body.length > 460) {
      body = PRES.extractQueryFocusedWindow(body, qCore, 460);
    } else if (!useArvb && body.length > 1500) {
      body = body.slice(0, 1500) + '…';
    }
    const prefix = `- [${h.date || '?'}] ${h.role === 'assistant' ? 'Assistant' : 'User'}: `;
    let ln = prefix + body;
    let tk = PRES.estimateTokens(ln) + 1;
    if (usedTok + tk > bodyBudget) {
      if (lines.length === 0) {
        const maxChars = Math.max(80, Math.floor((bodyBudget - PRES.estimateTokens(prefix) - 4) * 3.4));
        body = PRES.extractQueryFocusedWindow(body, qCore, maxChars);
        ln = prefix + body;
        tk = PRES.estimateTokens(ln) + 1;
        if (tk > bodyBudget) break;
      } else {
        break;
      }
    }
    lines.push(ln);
    usedTok += tk;
  }

  return header + (lines.length ? lines.join('\n') : '(none)') + (tailText ? '\n\n' + tailText : '');
}

// Persistent binary vector cache keyed by sha1(text)
function loadVecCache() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const idxPath = path.join(CACHE_DIR, 'idx.jsonl');
  const binPath = path.join(CACHE_DIR, 'vecs.bin');
  const map = new Map();
  let dim = 0;
  if (fs.existsSync(idxPath) && fs.existsSync(binPath)) {
    const buf = fs.readFileSync(binPath);
    const lines = fs.readFileSync(idxPath, 'utf8').split('\n').filter(Boolean);
    for (const ln of lines) {
      try {
        const o = JSON.parse(ln);
        dim = o.dim;
        const view = new Float32Array(buf.buffer, buf.byteOffset + o.offset, o.dim);
        map.set(o.hash, view);
      } catch {}
    }
  }
  return { map, dim, idxPath, binPath };
}

async function ensureEmbeddings(sfKey, textMap, cache) {
  const missing = [];
  for (const [h, txt] of textMap.entries()) {
    if (!cache.map.has(h)) missing.push({ hash: h, text: txt });
  }
  console.log(`[Dense BGE-M3 Cache] unique_needed=${textMap.size}, cached=${textMap.size - missing.length}, to_embed=${missing.length}`);
  if (!missing.length) return;

  const BATCH = 32;
  const chunks = [];
  for (let i = 0; i < missing.length; i += BATCH) chunks.push(missing.slice(i, i + BATCH));

  let curOffset = fs.existsSync(cache.binPath) ? fs.statSync(cache.binPath).size : 0;
  let embedded = 0;
  await runPool(chunks, 2, async (chunk) => {
    await sleep(450);
    const vecs = await embedBatch(sfKey, chunk.map(x => x.text));
    // Append atomically (single-threaded JS turn after await!)
    const bufs = [];
    const idxLines = [];
    for (let i = 0; i < chunk.length; i++) {
      const v = vecs[i];
      const b = Buffer.from(v.buffer, v.byteOffset, v.byteLength);
      bufs.push(b);
      idxLines.push(JSON.stringify({ hash: chunk[i].hash, offset: curOffset, dim: v.length }));
      cache.map.set(chunk[i].hash, v);
      curOffset += b.length;
    }
    fs.appendFileSync(cache.binPath, Buffer.concat(bufs));
    fs.appendFileSync(cache.idxPath, idxLines.join('\n') + '\n', 'utf8');
    embedded += chunk.length;
    if (embedded % 1600 === 0 || embedded >= missing.length) {
      console.log(`  [BGE-M3 Embed] ${embedded}/${missing.length}`);
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  let splitName = 'test', tag = 'open_dense_bge_m3_deepseek_test_lme', concurrency = 10, judgeConcurrency = 2, topKSessions = 10, pureDense = false, onlyArm = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--split') splitName = args[++i];
    else if (args[i] === '--tag') tag = args[++i];
    else if (args[i] === '--concurrency') concurrency = Math.max(1, Number(args[++i]) || 10);
    else if (args[i] === '--judge-concurrency') judgeConcurrency = Math.max(1, Number(args[++i]) || 2);
    else if (args[i] === '--top-k-sessions') topKSessions = Math.max(3, Number(args[++i]) || 10);
    else if (args[i] === '--pure-dense') pureDense = true;
    else if (args[i] === '--only-arm') onlyArm = args[++i];
  }

  const { dsKey, sfKey } = loadKeys();
  const split = JSON.parse(fs.readFileSync(SPLIT_FILE, 'utf8'));
  const lmeIds = new Set(splitName === 'dev' ? split.d_dev.longmemeval_s : split.d_test.longmemeval_s);
  const lmeRaw = JSON.parse(fs.readFileSync(LME_DATA_PATH, 'utf8'));

  const tasks = [];
  const textMap = new Map();
  for (const item of lmeRaw) {
    if (!lmeIds.has(item.question_id)) continue;
    const dates = item.haystack_dates || [];
    const sessions = (item.haystack_sessions || []).map((sess, si) => {
      const dt = parseIsoDateLoose(dates[si]);
      const turns = (sess || []).map(t => ({ role: t.role === 'assistant' ? 'assistant' : 'user', text: String(t.content || '') }));
      // Standard session representation for BGE-M3 dense embedding (up to 1800 chars preserving both user & assistant content)
      const rep = `[${dt || '?'}] ` + turns.map(t => (t.role === 'assistant' ? 'A: ' : 'U: ') + t.text.slice(0, 350)).join('\n').slice(0, 1800);
      const h = sha1('S:' + rep);
      if (!textMap.has(h)) textMap.set(h, rep);
      return { date: dt, turns, hash: h };
    });
    const qHash = sha1('Q:' + item.question);
    if (!textMap.has(qHash)) textMap.set(qHash, item.question);
    tasks.push({
      question_id: item.question_id,
      dataset: 'lme',
      question: item.question,
      question_date: parseIsoDateLoose(item.question_date),
      question_type: item.question_type,
      unanswerable: /_abs$/.test(item.question_id),
      gold_answer: String(item.answer ?? ''),
      qHash,
      sessions,
      roleStats: computeRoleStats(sessions)
    });
  }

  const cache = loadVecCache();
  await ensureEmbeddings(sfKey, textMap, cache);

  // Precompute top-K dense sessions for every task (EXACT SAME retrieved sessions across all 3 arms!)
  for (const t of tasks) {
    const qv = cache.map.get(t.qHash);
    const scored = t.sessions.map((s, si) => ({
      ...s,
      si,
      score: dot(qv, cache.map.get(s.hash))
    }));
    scored.sort((a, b) => b.score - a.score || a.si - b.si);
    t.topSessions = scored.slice(0, topKSessions);
  }

  const runDir = path.join(OUT_ROOT, tag);
  fs.mkdirSync(runDir, { recursive: true });
  const arms = onlyArm ? [onlyArm] : ['dense_raw', 'dense_arvb', 'dense_arvb_pres'];
  const ledger = new PRES.UsageLedger({ ratesRmbPer1M: DS_FLASH_OFFPEAK });
  const gradedByArm = {};

  let sfActive = 0;
  const sfWaiters = [];
  const withSfLimit = async (fn) => {
    while (sfActive >= judgeConcurrency) await new Promise(r => sfWaiters.push(r));
    sfActive++;
    try { return await fn(); } finally { sfActive--; if (sfWaiters.length) sfWaiters.shift()(); }
  };

  console.log(`[Open-Retriever Dense BGE-M3 Plug-In] tag=${tag} | tasks=${tasks.length} | topKSessions=${topKSessions} | pureDense=${pureDense}`);
  for (const arm of arms) {
    const outPath = path.join(runDir, `${arm}.jsonl`);
    const existing = new Map();
    if (fs.existsSync(outPath)) {
      for (const ln of fs.readFileSync(outPath, 'utf8').split('\n').filter(Boolean)) {
        try { const o = JSON.parse(ln); existing.set(o.question_id, o); } catch {}
      }
    }
    const todo = tasks.filter(t => !existing.has(t.question_id));
    console.log(`  [Arm ${arm}] cached=${existing.size}, todo=${todo.length}`);
    let doneN = existing.size;
    await runPool(todo, concurrency, async (t) => {
      const ctx = assembleDenseContext(t.topSessions, t.roleStats, t.question, t.question_date, arm, 3600, pureDense);
      const msgs = buildReaderPrompt(t.question, ctx, t.question_date);
      const res = await callLLM(DS_BASE, dsKey, 'deepseek-flash', msgs, { maxTokens: 3072, reasoningEffort: 'max' });
      if (res.usage) ledger.record(arm, res.usage);
      const jRes = await withSfLimit(async () => {
        await sleep(350);
        return await callLLM(SF_BASE, sfKey, JUDGE_MODEL, buildJudgePrompt(t, res.content), { maxTokens: 8, temperature: 0 });
      });
      const correct = /^yes\b/i.test(jRes.content);
      const row = {
        question_id: t.question_id,
        dataset: 'lme',
        question_type: t.question_type,
        arm,
        correct,
        ctx_chars: ctx.length,
        answer: res.content
      };
      fs.appendFileSync(outPath, JSON.stringify(row) + '\n', 'utf8');
      existing.set(t.question_id, row);
      doneN++;
      if (doneN % 50 === 0 || doneN === tasks.length) console.log(`    [${arm}] ${doneN}/${tasks.length}`);
    });
    gradedByArm[arm] = existing;
  }

  const summary = {
    tag,
    finished_at: new Date().toISOString(),
    retriever: `Dense Session RAG (${EMBED_MODEL}, topK=${topKSessions})`,
    reader: 'deepseek:deepseek-flash (effort=max)',
    judge: JUDGE_MODEL,
    n: tasks.length,
    arms: {},
    mcnemar: {},
    usage_ledger: ledger.summary(tasks.length * arms.length)
  };
  for (const arm of arms) {
    const map = gradedByArm[arm];
    const ok = tasks.filter(t => map.get(t.question_id)?.correct).length;
    const byCat = {};
    for (const t of tasks) {
      if (!byCat[t.question_type]) byCat[t.question_type] = { ok: 0, n: 0 };
      byCat[t.question_type].n++;
      if (map.get(t.question_id)?.correct) byCat[t.question_type].ok++;
    }
    for (const c of Object.keys(byCat)) byCat[c].acc = +(byCat[c].ok / byCat[c].n).toFixed(4);
    summary.arms[arm] = { ok, n: tasks.length, acc: +(ok / tasks.length).toFixed(4), ci95: wilsonCI95(ok, tasks.length), by_category: byCat };
  }
  const toBoolMap = arm => new Map(tasks.map(t => [t.question_id, !!gradedByArm[arm]?.get(t.question_id)?.correct]));
  if (!onlyArm) {
    summary.mcnemar = {
      raw_vs_arvb: mcnemarExact(toBoolMap('dense_raw'), toBoolMap('dense_arvb')),
      raw_vs_arvb_pres: mcnemarExact(toBoolMap('dense_raw'), toBoolMap('dense_arvb_pres')),
      arvb_vs_arvb_pres: mcnemarExact(toBoolMap('dense_arvb'), toBoolMap('dense_arvb_pres'))
    };
  }
  fs.writeFileSync(path.join(runDir, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log('\n[OPEN-DENSE BGE-M3 SUMMARY]\n' + JSON.stringify(summary, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
