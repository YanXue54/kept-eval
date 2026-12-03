'use strict';
/**
 * Phase 2 Experiment P2-1: Prospective Unseen External Validation with Dense BGE-M3
 * UPenn PersonaMem-v2 (32k, 200 distinct independent personas, exact 4-way MCQ, 0 LLM judge)
 *
 * Identical session-level Dense BGE-M3 + Locked ARVB protocol as eval_open_dense_plugin.js:
 *   - Strictly strips system persona prompt (ONLY user/assistant dialogue turns indexed)
 *   - Groups sequential turns into 10-turn sessions (~23 sessions/persona), embeds with BAAI/bge-m3
 *   - Retrieves identical top-10 dense sessions across ALL 4 arms (B = 3,600 tokens)
 *   - Arms:
 *       1) dense_raw            : Unconditioned top-10 dense sessions (1,500-char safety cap)
 *       2) dense_sym_qwindow    : Symmetric L=460 focused window on ALL turns (no role boost)
 *       3) dense_locked_arvb    : Strictly locked Algorithm 1 (alpha=1.15, gamma=0.03, L=460, IsAsstRecall ON)
 *       4) dense_arvb_no_guard  : Diagnostic isolating IsAsstRecall regex over-triggering on implicit prefs
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const R1 = argVal('--out-root', path.join(ROOT, 'open_benchmarks'));
const PRES = require(path.resolve(__dirname, '..', 'presentation.js'));
const DATA_PATH = argVal('--manifest', path.join(ROOT, 'open_benchmarks', 'prospective_personamem_v2_dense_200', 'prospective_200_clean.json'));
const CHAT_DIR = argVal('--chat-dir', path.join(ROOT, 'open_benchmarks', 'prospective_personamem_v2_dense_200', 'chats'));
function argVal(flag, defVal) {
  const i = process.argv.indexOf(flag);
  return (i >= 0 && i + 1 < process.argv.length) ? process.argv[i + 1] : defVal;
}
const IS_NON_REASONING = process.argv.includes('--non-reasoning');
const IS_DRY_RUN = process.argv.includes('--dry-run');
const BUDGET_TOK = Math.max(400, parseInt(argVal('--budget', '3600'), 10) || 3600);
const CUSTOM_OUT_TAG = argVal('--out-tag', '');
const CUSTOM_ARMS = argVal('--arms', '');
const CACHE_DIR = path.join(R1, '_pm2_dense_bge_m3_cache');
const OUT_DIR = path.join(
  R1,
  CUSTOM_OUT_TAG || (IS_NON_REASONING ? 'prospective_personamem_v2_dense_nonreasoning_200' : 'prospective_personamem_v2_dense_200')
);
if (!process.argv.includes('--dry-run')) { fs.mkdirSync(CACHE_DIR, { recursive: true }); fs.mkdirSync(OUT_DIR, { recursive: true }); }

const DS_BASE = 'https://api.deepseek.com';
const SF_BASE = 'https://api.siliconflow.cn/v1';
const EMBED_MODEL = 'BAAI/bge-m3';
const DS_RATES_OFFPEAK = { cached_input: 0.02, uncached_input: 1.00, output: 4.00 };
const IS_ASST_Q_RE = /(assistant|recommend|suggest|advice|tips\b|recipe|wrote|explained|you\s+(?:said|told|gave|recommended|suggested|listed|mentioned)|list\s+of|what\s+did\s+you)/i;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function sha1(s) { return crypto.createHash('sha1').update(String(s || '')).digest('hex'); }
function loadKeys() {
  const dsKey = process.env.DEEPSEEK_API_KEY || '';
  const sfKey = process.env.SILICONFLOW_API_KEY || '';
  return { dsKey, sfKey };
}
function normalizeVec(arr) {
  let n2 = 0; for (let i = 0; i < arr.length; i++) n2 += arr[i] * arr[i];
  const inv = n2 > 0 ? 1 / Math.sqrt(n2) : 1;
  const out = new Float32Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i] * inv;
  return out;
}
function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function wilsonCI95(ok, n) {
  const z = 1.959963984540054, p = ok / n, z2 = z * z, d = 1 + z2 / n;
  const c = (p + z2 / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / d;
  return [+(Math.max(0, c - h)).toFixed(4), +(Math.min(1, c + h)).toFixed(4)];
}
function binomP(b, c) {
  const n = b + c; if (!n) return 1;
  const k = Math.min(b, c); const lf = [0];
  for (let i = 1; i <= n; i++) lf.push(lf[i - 1] + Math.log(i));
  let t = 0;
  for (let i = 0; i <= k; i++) t += Math.exp(lf[n] - lf[i] - lf[n - i] - n * Math.log(2));
  return Math.min(1, +(2 * t).toFixed(6));
}
function erfc(x) {
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
function mcnemar(aMap, bMap) {
  let b = 0, c = 0, bo = 0, bf = 0;
  for (const [id, okA] of aMap.entries()) {
    const okB = !!bMap.get(id);
    if (!okA && okB) b++; else if (okA && !okB) c++; else if (okA && okB) bo++; else bf++;
  }
  const d = b + c;
  const chi2 = d ? Math.pow(Math.max(0, Math.abs(b - c) - 1), 2) / d : 0;
  return { b_rescued: b, c_regressed: c, net: b - c, both_ok: bo, both_fail: bf, chi2_cc: +chi2.toFixed(4), p_approx: +(d ? erfc(Math.sqrt(chi2 / 2)) : 1).toFixed(6), p_exact: binomP(b, c) };
}

function loadVecCache() {
  const idxPath = path.join(CACHE_DIR, 'idx.jsonl');
  const binPath = path.join(CACHE_DIR, 'vecs.bin');
  const map = new Map();
  let dim = 0;
  if (fs.existsSync(idxPath) && fs.existsSync(binPath)) {
    const buf = fs.readFileSync(binPath);
    for (const ln of fs.readFileSync(idxPath, 'utf8').split('\n').filter(Boolean)) {
      const o = JSON.parse(ln);
      dim = o.dim;
      map.set(o.hash, new Float32Array(buf.buffer, buf.byteOffset + o.offset, o.dim));
    }
  }
  return { map, dim, idxPath, binPath };
}

async function embedBatch(sfKey, texts) {
  let delay = 800;
  for (let a = 0; a < 14; a++) {
    try {
      const resp = await fetch(`${SF_BASE}/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sfKey}` },
        body: JSON.stringify({ model: EMBED_MODEL, input: texts }),
        signal: AbortSignal.timeout(60000)
      });
      if (resp.status === 429 || resp.status >= 500) throw new Error('RETRY_' + resp.status);
      if (!resp.ok) throw new Error('HTTP_' + resp.status + ': ' + (await resp.text()).slice(0, 120));
      const j = await resp.json();
      const sorted = (j.data || []).sort((x, y) => x.index - y.index);
      return sorted.map(x => normalizeVec(x.embedding));
    } catch (e) {
      if (a === 13) throw e;
      await sleep(delay + Math.random() * 500);
      delay = Math.min(20000, Math.round(delay * 1.5));
    }
  }
}

async function ensureEmbeddings(sfKey, textMap, cache) {
  const missing = [];
  for (const [h, txt] of textMap.entries()) if (!cache.map.has(h)) missing.push([h, txt]);
  console.log(`[Embed Cache] total=${textMap.size}, cached=${cache.map.size}, missing=${missing.length}`);
  if (!missing.length) return;
  let offset = fs.existsSync(cache.binPath) ? fs.statSync(cache.binPath).size : 0;
  const BATCH = 32;
  const batches = [];
  for (let i = 0; i < missing.length; i += BATCH) batches.push(missing.slice(i, i + BATCH));
  let done = 0;
  await runPool(batches, 4, async batch => {
    const vecs = await embedBatch(sfKey, batch.map(x => x[1]));
    for (let k = 0; k < batch.length; k++) {
      const [h] = batch[k];
      const v = vecs[k];
      const bytes = Buffer.from(v.buffer, v.byteOffset, v.byteLength);
      fs.appendFileSync(cache.binPath, bytes);
      fs.appendFileSync(cache.idxPath, JSON.stringify({ hash: h, offset, dim: v.length }) + '\n');
      offset += bytes.length;
      cache.map.set(h, v);
      cache.dim = v.length;
    }
    done += batch.length;
    if (done % 640 === 0 || done === missing.length) console.log(`  [Embed BGE-M3] ${done}/${missing.length}`);
  });
}

function computeRoleStats(sessions) {
  let uN = 0, uC = 0, aN = 0, aC = 0;
  for (const s of sessions) for (const t of s.turns) {
    if (t.role === 'assistant') { aN++; aC += t.text.length; } else { uN++; uC += t.text.length; }
  }
  const uAvg = uN ? uC / uN : 0, aAvg = aN ? aC / aN : 0;
  return { uN, aN, uAvg: Math.round(uAvg), aAvg: Math.round(aAvg), ratio: uAvg ? +(aAvg / uAvg).toFixed(2) : 0,
           isAsym: aN >= 8 && uN >= 8 && aAvg >= 550 && uAvg > 0 && (aAvg / uAvg) >= 2.0 };
}

function assembleStrictDense(topSessions, roleStats, query, arm, budget) {
  const B = budget || 3600;
  const qCore = new Set(PRES.extractCoreQueryTokens(query));
  const isAsstQ = IS_ASST_Q_RE.test(query);
  const useArvb = (arm === 'dense_locked_arvb' && roleStats.isAsym && !isAsstQ) ||
                  (arm === 'dense_arvb_no_guard' && roleStats.isAsym);

  const cands = [];
  topSessions.forEach((s, sRank) => {
    s.turns.forEach((t, tIdx) => {
      const low = t.text.toLowerCase();
      let qHit = 0;
      for (const kw of qCore) if (low.includes(kw)) qHit++;
      cands.push({ turnIdx: t.turnIdx, role: t.role, text: t.text, score: s.score, sRank, tIdx, qHit });
    });
  });

  const ordered = cands.slice();
  if (useArvb) {
    ordered.sort((a, b) => {
      const ba = a.role === 'user' ? a.score + 0.15 * Math.abs(a.score) : a.score;
      const bb = b.role === 'user' ? b.score + 0.15 * Math.abs(b.score) : b.score;
      const sa = ba + Math.min(0.12, a.qHit * 0.03);
      const sb = bb + Math.min(0.12, b.qHit * 0.03);
      return sb - sa || a.sRank - b.sRank || a.tIdx - b.tIdx;
    });
  }

  const header = 'Retrieved Conversation Turns (Dense BGE-M3):\n';
  const bodyBudget = Math.max(0, B - PRES.estimateTokens(header));
  const lines = [];
  let usedTok = 0, userCount = 0;
  for (const h of ordered) {
    let body = h.text.replace(/\s+/g, ' ').trim();
    if (arm === 'dense_sym_qwindow') {
      if (body.length > 460) body = PRES.extractQueryFocusedWindow(body, qCore, 460);
    } else if (useArvb) {
      if (h.role === 'assistant' && body.length > 460) body = PRES.extractQueryFocusedWindow(body, qCore, 460);
    } else {
      if (body.length > 1500) body = body.slice(0, 1500) + '…';
    }
    const prefix = `- [Turn ${h.turnIdx}] ${h.role === 'assistant' ? 'Assistant' : 'User'}: `;
    let ln = prefix + body;
    let tk = PRES.estimateTokens(ln) + 1;
    if (usedTok + tk > bodyBudget) {
      if (lines.length === 0) {
        const maxC = Math.max(80, Math.floor((bodyBudget - PRES.estimateTokens(prefix) - 4) * 3.4));
        body = PRES.extractQueryFocusedWindow(body, qCore, maxC);
        ln = prefix + body;
        tk = PRES.estimateTokens(ln) + 1;
        if (tk > bodyBudget) break;
      } else {
        break;
      }
    }
    lines.push(ln);
    if (h.role === 'user') userCount++;
    usedTok += tk;
  }
  const full = header + (lines.length ? lines.join('\n') : '(none)');
  return { ctx: full, est_tokens: PRES.estimateTokens(full), packed_turns: lines.length, user_turns: userCount, arvb_active: useArvb };
}

function buildMCQPrompt(item, ctx) {
  const sys = [
    'You are a personalized AI assistant choosing the single best response to a user query based ONLY on the retrieved past conversation turns.',
    'Carefully infer the user\'s implicit preferences, habits, background, and updates from the retrieved user turns.',
    'Output ONLY the single capital letter of the best option: A, B, C, or D (nothing else).'
  ].join('\n');
  const optsBlock = ['A', 'B', 'C', 'D'].map(L => `(${L}) ${item.options[L]}`).join('\n\n');
  return [
    { role: 'system', content: sys },
    { role: 'user', content: `${ctx}\n\nCurrent User Query: ${item.query}\n\nCandidate Responses:\n${optsBlock}\n\nBest option letter (A, B, C, or D):` }
  ];
}

function parseLetter(raw) {
  const s = String(raw || '').trim();
  const m1 = s.match(/^\(?([ABCD])\)?[\.\):]?$/i);
  if (m1) return m1[1].toUpperCase();
  const m2 = s.match(/(?:option|answer|choice|letter)\s*(?:is|:)?\s*\(?([ABCD])\)?\b/i);
  if (m2) return m2[1].toUpperCase();
  const m3 = s.match(/\b([ABCD])\b/);
  return m3 ? m3[1].toUpperCase() : '?';
}

async function callDS(dsKey, messages) {
  let delay = 900;
  for (let a = 0; a < 24; a++) {
    try {
      const payload = IS_NON_REASONING
        ? { model: 'deepseek-chat', messages, max_tokens: 16, temperature: 0 }
        : { model: 'deepseek-flash', messages, max_tokens: 2048, reasoning_effort: 'max' };
      const resp = await fetch(`${DS_BASE}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dsKey}` },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(120000)
      });
      if (resp.status === 402 || resp.status === 403) throw new Error('FATAL_BILLING_' + resp.status);
      if (resp.status === 429 || resp.status >= 500) throw new Error('RETRY_' + resp.status);
      if (!resp.ok) throw new Error('HTTP_' + resp.status);
      const j = await resp.json();
      const msg = j?.choices?.[0]?.message || {};
      return { content: String(msg.content || '').trim(), usage: j?.usage || {} };
    } catch (e) {
      if (String(e.message || '').startsWith('FATAL_BILLING_')) throw e;
      if (a === 23) throw e;
      await sleep(delay + Math.random() * 600);
      delay = Math.min(30000, Math.round(delay * 1.45));
    }
  }
}

async function runPool(items, conc, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(conc, items.length) }, async () => {
    while (true) { const k = i++; if (k >= items.length) break; await fn(items[k], k); }
  }));
}

async function main() {
  if (IS_DRY_RUN) {
    const manPath = fs.existsSync(DATA_PATH)
      ? DATA_PATH
      : path.join(ROOT, 'open_benchmarks', 'prospective_personamem_v2_dense_200', 'prospective_200_manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manPath, 'utf8'));
    const items = manifest.items || [];
    const chatsExist = fs.existsSync(CHAT_DIR) ? fs.readdirSync(CHAT_DIR).filter(f => f.endsWith('.json')).length : 0;
    const guardHits = items.filter(it => it.query ? IS_ASST_Q_RE.test(it.query) : Boolean(it.is_asst_recall_trigger)).length;
    console.log(JSON.stringify({
      mode: 'dry-run',
      manifest_path: path.relative(ROOT, manPath),
      hf_repo: manifest.hf_repo,
      hf_sha: manifest.hf_sha,
      seed: manifest.seed,
      items: items.length,
      local_chats_present: chatsExist,
      budget_tokens: BUDGET_TOK,
      is_asst_recall_guard_triggers: guardHits,
      sample_item0_id: items[0] ? items[0].id : null,
      note: chatsExist < items.length
        ? 'Run reconstruct_personamem_v2_200.py to rebuild prospective_200_clean.json and fetch raw HF chats before live API execution.'
        : 'All chats present; set DEEPSEEK_API_KEY and SILICONFLOW_API_KEY to execute live evaluation.'
    }, null, 2));
    return;
  }
  const { dsKey, sfKey } = loadKeys();
  if (!dsKey || !sfKey) throw new Error('Set DEEPSEEK_API_KEY and SILICONFLOW_API_KEY environment variables before running live evaluation (or pass --dry-run for zero-cost verification).');
  const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const textMap = new Map();
  const SESS_SIZE = 10; // 10 turns per session (~23 sessions per 32k persona history)
  const TOP_K = 10;

  const tasks = data.items.map(it => {
    const raw = JSON.parse(fs.readFileSync(path.join(CHAT_DIR, it.chat_file), 'utf8'));
    const turns = [];
    let ti = 0;
    for (const m of (raw.chat_history || [])) {
      if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;
      ti++;
      turns.push({ turnIdx: ti, role: m.role, text: String(m.content || '') });
    }
    const sessions = [];
    for (let s = 0; s < turns.length; s += SESS_SIZE) {
      const slice = turns.slice(s, s + SESS_SIZE);
      const rep = slice.map(t => (t.role === 'assistant' ? 'A: ' : 'U: ') + t.text.slice(0, 350)).join('\n').slice(0, 1800);
      const h = sha1('PM2S:' + rep);
      if (!textMap.has(h)) textMap.set(h, rep);
      sessions.push({ si: sessions.length, turns: slice, hash: h });
    }
    const qHash = sha1('PM2Q:' + it.query);
    if (!textMap.has(qHash)) textMap.set(qHash, it.query);
    return { ...it, sessions, qHash, roleStats: computeRoleStats(sessions) };
  });

  const cache = loadVecCache();
  await ensureEmbeddings(sfKey, textMap, cache);

  for (const t of tasks) {
    const qv = cache.map.get(t.qHash);
    const scored = t.sessions.map(s => ({ ...s, score: dot(qv, cache.map.get(s.hash)) }));
    scored.sort((a, b) => b.score - a.score || a.si - b.si);
    t.topSessions = scored.slice(0, TOP_K);
  }

  const ARMS = CUSTOM_ARMS ? CUSTOM_ARMS.split(',').map(s => s.trim()).filter(Boolean) : ['dense_raw', 'dense_sym_qwindow', 'dense_locked_arvb', 'dense_arvb_no_guard'];
  const survStats = {};
  console.log(`\n[PersonaMem-v2 Dense BGE-M3 | n=${tasks.length}, topK=${TOP_K} sess, B=${BUDGET_TOK}, out=${path.basename(OUT_DIR)}] Gold-Snippet Survival:`);
  for (const arm of ARMS) {
    let sumTurns = 0, sumUser = 0, goldHit = 0, goldDenom = 0, activeN = 0, top10Recall = 0;
    for (const t of tasks) {
      const r = assembleStrictDense(t.topSessions, t.roleStats, t.query, arm, BUDGET_TOK);
      sumTurns += r.packed_turns; sumUser += r.user_turns;
      if (r.arvb_active) activeN++;
      const needle = (t.gold_snippet_head || '').slice(0, 60).replace(/\s+/g, ' ').trim().toLowerCase();
      if (needle.length >= 20) {
        goldDenom++;
        if (r.ctx.toLowerCase().includes(needle)) goldHit++;
        const poolTxt = t.topSessions.flatMap(s => s.turns.map(x => x.text)).join(' ').replace(/\s+/g, ' ').toLowerCase();
        if (poolTxt.includes(needle)) top10Recall++;
      }
    }
    survStats[arm] = { activeN, mean_turns: +(sumTurns / tasks.length).toFixed(1), user_share_pct: +(sumUser * 100 / Math.max(1, sumTurns)).toFixed(1),
                       gold_in_ctx: goldHit, gold_in_top10: top10Recall, gold_denom: goldDenom,
                       gold_in_ctx_pct: +(goldHit * 100 / Math.max(1, goldDenom)).toFixed(1),
                       gold_in_top10_pct: +(top10Recall * 100 / Math.max(1, goldDenom)).toFixed(1) };
    console.log(`  ${arm.padEnd(20)} | active=${activeN}/200 | turns=${survStats[arm].mean_turns} | u%=${survStats[arm].user_share_pct}% | top10_recall=${top10Recall}/${goldDenom} (${survStats[arm].gold_in_top10_pct}%) | gold_in_ctx=${goldHit}/${goldDenom} (${survStats[arm].gold_in_ctx_pct}%)`);
  }

  const ledger = new PRES.UsageLedger({ ratesRmbPer1M: DS_RATES_OFFPEAK });
  const maps = {};
  const armRes = {};

  for (const arm of ARMS) {
    const outPath = path.join(OUT_DIR, `${arm}.jsonl`);
    const existing = new Map();
    if (fs.existsSync(outPath)) {
      for (const ln of fs.readFileSync(outPath, 'utf8').split('\n').filter(Boolean)) {
        try { const o = JSON.parse(ln); existing.set(o.id, o); } catch {}
      }
    }
    const todo = tasks.filter(t => !existing.has(t.id));
    console.log(`[PM2-Dense | ${arm}] cached=${existing.size}, todo=${todo.length}`);
    let done = existing.size;
    await runPool(todo, 14, async t => {
      const p = assembleStrictDense(t.topSessions, t.roleStats, t.query, arm, BUDGET_TOK);
      const res = await callDS(dsKey, buildMCQPrompt(t, p.ctx));
      if (res.usage) ledger.record(arm, res.usage);
      const pred = parseLetter(res.content);
      const correct = pred === t.gold_letter;
      const rec = {
        id: t.id, persona_id: t.persona_id, pref_type: t.pref_type, rho: t.roleStats.ratio,
        arvb_active: p.arvb_active, packed_turns: p.packed_turns, est_tokens: p.est_tokens,
        prompt_tokens: res.usage?.prompt_tokens || 0, gold: t.gold_letter, pred, raw: res.content.slice(0, 80), correct
      };
      fs.appendFileSync(outPath, JSON.stringify(rec) + '\n', 'utf8');
      existing.set(t.id, rec);
      done++;
      if (done % 50 === 0 || done === tasks.length) {
        const okNow = [...existing.values()].filter(x => x.correct).length;
        console.log(`  [PM2-Dense | ${arm}] ${done}/${tasks.length} ok=${okNow} (${(okNow * 100 / done).toFixed(2)}%)`);
      }
    });
    const m = new Map([...existing.values()].map(x => [x.id, !!x.correct]));
    maps[arm] = m;
    const ok = [...m.values()].filter(Boolean).length;
    const byType = {};
    for (const o of existing.values()) {
      const k = o.pref_type || 'unknown';
      if (!byType[k]) byType[k] = { ok: 0, n: 0 };
      byType[k].n++; if (o.correct) byType[k].ok++;
    }
    for (const k of Object.keys(byType)) byType[k].acc = +(byType[k].ok / byType[k].n).toFixed(4);
    armRes[arm] = { ok, n: tasks.length, acc: +(ok / tasks.length).toFixed(4), ci95: wilsonCI95(ok, tasks.length), by_type: byType };
  }

  const mcnemarOut = {};
  const pairDefs = [
    ['raw_vs_sym', 'dense_raw', 'dense_sym_qwindow'],
    ['raw_vs_locked_arvb', 'dense_raw', 'dense_locked_arvb'],
    ['raw_vs_arvb_no_guard', 'dense_raw', 'dense_arvb_no_guard'],
    ['sym_vs_locked_arvb', 'dense_sym_qwindow', 'dense_locked_arvb'],
    ['sym_vs_arvb_no_guard', 'dense_sym_qwindow', 'dense_arvb_no_guard'],
    ['locked_arvb_vs_no_guard', 'dense_locked_arvb', 'dense_arvb_no_guard']
  ];
  for (const [k, a, b] of pairDefs) if (maps[a] && maps[b]) mcnemarOut[k] = mcnemar(maps[a], maps[b]);
  const summary = {
    benchmark: 'UPenn PersonaMem-v2 Dense BGE-M3 (32k, 200 independent personas, exact 4-way MCQ, 0 LLM judge)',
    hf_sha: data.hf_sha,
    seed: data.seed,
    budget: BUDGET_TOK,
    n: tasks.length,
    retriever: 'Dense Session RAG (BAAI/bge-m3, 10-turn sessions, topK=10)',
    survival: survStats,
    arms: armRes,
    mcnemar: mcnemarOut,
    usage_ledger: ledger.summary()
  };
  fs.writeFileSync(path.join(OUT_DIR, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log('\n=== PROSPECTIVE PERSONAMEM-V2 DENSE COMPLETE ===');
  console.log(JSON.stringify(summary, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
