'use strict';
/**
 * Phase 2 Experiment P2-2: Turn-Level Dense BAAI/bge-m3 Strong Baseline (LongMemEval_S D_test, n = 400)
 *
 * Directly addresses Reviewer 2 (§2.1 Retrieval-Granularity Confound):
 *   - Uses the EXACT same top-10 BAAI/bge-m3 sessions per question as eval_open_dense_plugin.js
 *   - Embeds every individual turn inside those top-10 sessions with BAAI/bge-m3 (SHA-1 cached)
 *   - Evaluates two arms under B = 3,600 tokens, DeepSeek-Flash reader, Qwen2.5-72B-Instruct judge:
 *       1) turn_dense_raw  : Pure turn-level cosine ranking (no role boost, 1,500-char cap)
 *       2) turn_dense_arvb : Exact same turn-level cosine scores + locked ARVB (alpha=1.15, gamma=0.03, L=460)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = 'c:/Users/yx/projects/yanghua';
const R1 = path.join(ROOT, 'eval', 'results_r1');
const PRES = require(path.join(ROOT, 'app', 'lib', 'presentation.js'));
const SPLIT_FILE = path.join(ROOT, 'eval', 'splits', 'disjoint_split_seed20261202.json');
const LME_DATA_PATH = path.join(ROOT, 'eval', 'data', 'longmemeval_s_cleaned.json');
const SESS_CACHE_DIR = path.join(R1, '_dense_bge_m3_cache');
const TURN_CACHE_DIR = path.join(R1, '_turn_dense_bge_m3_cache');
const OUT_DIR = path.join(R1, 'open_turn_dense_bge_m3_test_lme');
fs.mkdirSync(TURN_CACHE_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const DS_BASE = 'https://api.deepseek.com';
const SF_BASE = 'https://api.siliconflow.cn/v1';
const EMBED_MODEL = 'BAAI/bge-m3';
const JUDGE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';
const DS_RATES_OFFPEAK = { cached_input: 0.02, uncached_input: 1.00, output: 4.00 };
const IS_ASST_Q_RE = /(assistant|recommend|suggest|advice|tips\b|recipe|wrote|explained|you\s+(?:said|told|gave|recommended|suggested|listed|mentioned)|list\s+of|what\s+did\s+you)/i;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function sha1(s) { return crypto.createHash('sha1').update(String(s || '')).digest('hex'); }
function loadKeys() {
  const sec = JSON.parse(fs.readFileSync(path.join(process.env.APPDATA || '', 'yanghua', 'secret.json'), 'utf8'));
  const dec = v => String(v || '').startsWith('enc:1:') ? Buffer.from(String(v).slice(6), 'base64').toString('utf8') : String(v || '');
  return { dsKey: process.env.DEEPSEEK_API_KEY || dec(sec.apiKey), sfKey: process.env.SILICONFLOW_API_KEY || dec(sec.embedApiKey) };
}
function parseIsoDateLoose(raw) {
  const m = String(raw || '').trim().match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : String(raw || '').slice(0, 10);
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
function mcnemar(aMap, bMap) {
  let b = 0, c = 0, bo = 0, bf = 0;
  for (const [id, okA] of aMap.entries()) {
    if (!bMap.has(id)) continue;
    const okB = !!bMap.get(id);
    if (!okA && okB) b++; else if (okA && !okB) c++; else if (okA && okB) bo++; else bf++;
  }
  const d = b + c;
  const chi2 = d ? Math.pow(Math.max(0, Math.abs(b - c) - 1), 2) / d : 0;
  return { b_rescued: b, c_regressed: c, net: b - c, both_ok: bo, both_fail: bf, chi2_cc: +chi2.toFixed(4), p_exact: binomP(b, c) };
}

function loadCache(dir) {
  const idxPath = path.join(dir, 'idx.jsonl');
  const binPath = path.join(dir, 'vecs.bin');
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

async function runPool(items, conc, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(conc, items.length) }, async () => {
    while (true) { const k = i++; if (k >= items.length) break; await fn(items[k], k); }
  }));
}

async function embedBatch(sfKey, texts) {
  let delay = 800;
  for (let a = 0; a < 16; a++) {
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
      if (a === 15) throw e;
      await sleep(delay + Math.random() * 600);
      delay = Math.min(25000, Math.round(delay * 1.5));
    }
  }
}

async function ensureTurnEmbeddings(sfKey, textMap, cache) {
  const missing = [];
  for (const [h, txt] of textMap.entries()) if (!cache.map.has(h)) missing.push([h, txt]);
  console.log(`[Turn Embed Cache] total=${textMap.size}, cached=${cache.map.size}, missing=${missing.length}`);
  if (!missing.length) return;
  let offset = fs.existsSync(cache.binPath) ? fs.statSync(cache.binPath).size : 0;
  const BATCH = 32;
  const batches = [];
  for (let i = 0; i < missing.length; i += BATCH) batches.push(missing.slice(i, i + BATCH));
  let done = 0;
  const t0 = Date.now();
  await runPool(batches, 6, async batch => {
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
    if (done % 3200 === 0 || done === missing.length) {
      const el = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`  [Turn Embed BGE-M3] ${done}/${missing.length} (${el}s)`);
    }
  });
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

async function callLLM(baseUrl, apiKey, model, messages, opts) {
  let delay = 900;
  for (let a = 0; a < 24; a++) {
    try {
      const payload = { model, messages, max_tokens: opts.maxTokens || 2048 };
      if (opts.reasoningEffort) payload.reasoning_effort = opts.reasoningEffort;
      if (opts.temperature !== undefined) payload.temperature = opts.temperature;
      const resp = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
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

function assembleTurnDense(turnCands, roleStats, query, arm, budget) {
  const B = budget || 3600;
  const qCore = new Set(PRES.extractCoreQueryTokens(query));
  const isAsstQ = IS_ASST_Q_RE.test(query);
  const useArvb = (arm === 'turn_dense_arvb') && roleStats.isAsym && !isAsstQ;

  const ordered = turnCands.map(c => {
    const low = c.text.toLowerCase();
    let qHit = 0;
    for (const kw of qCore) if (low.includes(kw)) qHit++;
    const sPrime = useArvb
      ? (c.role === 'user' ? c.turnScore + 0.15 * Math.abs(c.turnScore) : c.turnScore) + Math.min(0.12, qHit * 0.03)
      : c.turnScore;
    return { ...c, sPrime };
  });
  ordered.sort((a, b) => b.sPrime - a.sPrime || a.sRank - b.sRank || a.tIdx - b.tIdx);

  const header = 'Retrieved Conversation Turns (Turn-Level Dense BGE-M3):\n';
  const bodyBudget = Math.max(0, B - PRES.estimateTokens(header));
  const lines = [];
  let usedTok = 0, goldIdKept = 0, goldUnclip = 0;
  const sessSet = new Set();
  for (const h of ordered) {
    let body = h.text.replace(/\s+/g, ' ').trim();
    let clipped = false;
    if (useArvb && h.role === 'assistant' && body.length > 460) {
      body = PRES.extractQueryFocusedWindow(body, qCore, 460); clipped = true;
    } else if (!useArvb && body.length > 1500) {
      body = body.slice(0, 1500) + '…'; clipped = true;
    }
    const prefix = `- [${h.date || '?'}] ${h.role === 'assistant' ? 'Assistant' : 'User'}: `;
    let ln = prefix + body;
    let tk = PRES.estimateTokens(ln) + 1;
    if (usedTok + tk > bodyBudget) {
      if (lines.length === 0) {
        const maxC = Math.max(80, Math.floor((bodyBudget - PRES.estimateTokens(prefix) - 4) * 3.4));
        body = PRES.extractQueryFocusedWindow(body, qCore, maxC); clipped = true;
        ln = prefix + body; tk = PRES.estimateTokens(ln) + 1;
        if (tk > bodyBudget) break;
      } else break;
    }
    lines.push(ln); usedTok += tk; sessSet.add(h.sRank);
    if (h.has_answer) { goldIdKept++; if (!clipped) goldUnclip++; }
  }
  const ctx = header + (lines.length ? lines.join('\n') : '(none)');
  return { ctx, packed_turns: lines.length, distinct_sess: sessSet.size, goldIdKept, goldUnclip };
}

async function main() {
  const { dsKey, sfKey } = loadKeys();
  const split = JSON.parse(fs.readFileSync(SPLIT_FILE, 'utf8'));
  const testIds = new Set(split.d_test.longmemeval_s);
  const lmeRaw = JSON.parse(fs.readFileSync(LME_DATA_PATH, 'utf8'));
  const sessCache = loadCache(SESS_CACHE_DIR);
  const turnCache = loadCache(TURN_CACHE_DIR);

  const tasks = [];
  const turnTextMap = new Map();

  for (const item of lmeRaw) {
    if (!testIds.has(item.question_id)) continue;
    const qv = sessCache.map.get(sha1('Q:' + item.question));
    const dates = item.haystack_dates || [];
    let uN = 0, uC = 0, aN = 0, aC = 0;
    const sessions = (item.haystack_sessions || []).map((sess, si) => {
      const dt = parseIsoDateLoose(dates[si]);
      const turns = (sess || []).map((t, ti) => {
        const role = t.role === 'assistant' ? 'assistant' : 'user';
        const text = String(t.content || '');
        if (role === 'assistant') { aN++; aC += text.length; } else { uN++; uC += text.length; }
        return { role, text, has_answer: !!t.has_answer, tIdx: ti };
      });
      const rep = `[${dt || '?'}] ` + turns.map(t => (t.role === 'assistant' ? 'A: ' : 'U: ') + t.text.slice(0, 350)).join('\n').slice(0, 1800);
      const score = dot(qv, sessCache.map.get(sha1('S:' + rep)));
      return { si, dt, turns, score };
    });
    sessions.sort((a, b) => b.score - a.score || a.si - b.si);
    const top10 = sessions.slice(0, 10);
    const turnItems = [];
    top10.forEach((s, sRank) => {
      s.turns.forEach(t => {
        const rep = `[${s.dt || '?'}] ${t.role === 'assistant' ? 'A' : 'U'}: ${t.text.slice(0, 1000)}`;
        const tHash = sha1('T:' + rep);
        if (!turnTextMap.has(tHash)) turnTextMap.set(tHash, rep);
        turnItems.push({ date: s.dt, role: t.role, text: t.text, has_answer: t.has_answer, sRank, tIdx: t.tIdx, tHash });
      });
    });
    const uAvg = uN ? uC / uN : 0, aAvg = aN ? aC / aN : 0;
    tasks.push({
      question_id: item.question_id, question: item.question, question_date: parseIsoDateLoose(item.question_date),
      question_type: item.question_type, unanswerable: /_abs$/.test(item.question_id),
      gold_answer: String(item.answer ?? ''), qv, turnItems,
      roleStats: { uN, aN, uAvg, aAvg, ratio: uAvg ? +(aAvg / uAvg).toFixed(2) : 0, isAsym: aN >= 8 && uN >= 8 && aAvg >= 550 && uAvg > 0 && (aAvg / uAvg) >= 2.0 }
    });
  }

  await ensureTurnEmbeddings(sfKey, turnTextMap, turnCache);

  for (const t of tasks) {
    t.turnCands = t.turnItems.map(x => ({ ...x, turnScore: dot(t.qv, turnCache.map.get(x.tHash)) }));
  }

  // Zero-cost survival diagnostics first
  const ARMS = ['turn_dense_raw', 'turn_dense_arvb'];
  const surv = {};
  for (const arm of ARMS) {
    let gTot = 0, gId = 0, gUnc = 0, totTurns = 0, totSess = 0;
    for (const t of tasks) {
      const r = assembleTurnDense(t.turnCands, t.roleStats, t.question, arm, 3600);
      gTot += t.turnCands.filter(x => x.has_answer).length;
      gId += r.goldIdKept; gUnc += r.goldUnclip; totTurns += r.packed_turns; totSess += r.distinct_sess;
    }
    surv[arm] = {
      mean_turns: +(totTurns / tasks.length).toFixed(1),
      mean_sess: +(totSess / tasks.length).toFixed(2),
      micro_id_surv_pct: +(100 * gId / gTot).toFixed(2),
      micro_unclip_pct: +(100 * gUnc / gTot).toFixed(2)
    };
    console.log(`[Turn-Dense Survival | ${arm}]`, surv[arm]);
  }

  const ledger = new PRES.UsageLedger({ ratesRmbPer1M: DS_RATES_OFFPEAK });
  const maps = {};
  const armRes = {};

  for (const arm of ARMS) {
    const outPath = path.join(OUT_DIR, `${arm}.jsonl`);
    const existing = new Map();
    if (fs.existsSync(outPath)) {
      for (const ln of fs.readFileSync(outPath, 'utf8').split('\n').filter(Boolean)) {
        try { const o = JSON.parse(ln); existing.set(o.question_id, o); } catch {}
      }
    }
    const todo = tasks.filter(t => !existing.has(t.question_id));
    console.log(`[Turn-Dense | ${arm}] cached=${existing.size}, todo=${todo.length}`);
    let done = existing.size;
    await runPool(todo, 12, async t => {
      const p = assembleTurnDense(t.turnCands, t.roleStats, t.question, arm, 3600);
      const ans = await callLLM(DS_BASE, dsKey, 'deepseek-flash', buildReaderPrompt(t.question, p.ctx, t.question_date), { maxTokens: 2048, reasoningEffort: 'max' });
      if (ans.usage) ledger.record(arm, ans.usage);
      const jdg = await callLLM(SF_BASE, sfKey, JUDGE_MODEL, buildJudgePrompt(t, ans.content), { maxTokens: 8, temperature: 0 });
      const correct = /^yes\b/i.test(jdg.content);
      const rec = { question_id: t.question_id, dataset: 'lme', question_type: t.question_type, arm, correct, ctx_chars: p.ctx.length, answer: ans.content };
      fs.appendFileSync(outPath, JSON.stringify(rec) + '\n', 'utf8');
      existing.set(t.question_id, rec);
      done++;
      if (done % 50 === 0 || done === tasks.length) {
        const okNow = [...existing.values()].filter(x => x.correct).length;
        console.log(`  [Turn-Dense | ${arm}] ${done}/${tasks.length} ok=${okNow} (${(100 * okNow / done).toFixed(2)}%)`);
      }
    });
    const m = new Map([...existing.values()].map(x => [x.question_id, !!x.correct]));
    maps[arm] = m;
    const ok = [...m.values()].filter(Boolean).length;
    const byType = {};
    for (const o of existing.values()) {
      const k = o.question_type || 'unknown';
      if (!byType[k]) byType[k] = { ok: 0, n: 0 };
      byType[k].n++; if (o.correct) byType[k].ok++;
    }
    for (const k of Object.keys(byType)) byType[k].acc = +(byType[k].ok / byType[k].n).toFixed(4);
    armRes[arm] = { ok, n: tasks.length, acc: +(ok / tasks.length).toFixed(4), ci95: wilsonCI95(ok, tasks.length), by_type: byType };
  }

  // Load existing session-level dense_raw & dense_arvb for exact paired McNemar comparison!
  const loadBool = p => {
    const m = new Map();
    for (const ln of fs.readFileSync(p, 'utf8').split('\n').filter(Boolean)) {
      const o = JSON.parse(ln); m.set(o.question_id, !!o.correct);
    }
    return m;
  };
  const sessRaw = loadBool(path.join(R1, 'open_dense_bge_m3_deepseek_test_lme', 'dense_raw.jsonl'));
  const sessArvb = loadBool(path.join(R1, 'open_dense_bge_m3_deepseek_test_lme', 'dense_arvb.jsonl'));

  const summary = {
    benchmark: 'LongMemEval_S D_test (n = 400) Turn-Level Dense BAAI/bge-m3 Baseline',
    n: tasks.length,
    survival: surv,
    arms: armRes,
    mcnemar: {
      turn_raw_vs_turn_arvb: mcnemar(maps.turn_dense_raw, maps.turn_dense_arvb),
      sess_raw_vs_turn_raw: mcnemar(sessRaw, maps.turn_dense_raw),
      turn_raw_vs_sess_arvb: mcnemar(maps.turn_dense_raw, sessArvb),
      sess_arvb_vs_turn_arvb: mcnemar(sessArvb, maps.turn_dense_arvb)
    },
    usage_ledger: ledger.summary()
  };
  fs.writeFileSync(path.join(OUT_DIR, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log('\n=== TURN-LEVEL DENSE BGE-M3 COMPLETE ===');
  console.log(JSON.stringify(summary, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
