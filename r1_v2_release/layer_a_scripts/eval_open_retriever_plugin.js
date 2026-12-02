#!/usr/bin/env node
'use strict';
/**
 * Standalone Open-Retriever Plug-In Benchmark (100% Open-Sourceable, Zero Proprietary Kept Core Imports)
 *
 * Proves that our two open-sourceable mechanisms generalize BEYOND closed-source Kept onto a textbook
 * Okapi BM25 (k1=1.5, b=0.75) retriever over raw benchmark turns:
 *   Arm 1: bm25_raw        — Vanilla Okapi BM25 top turns E (maxTokens=3600)
 *   Arm 2: bm25_arvb       — Same BM25 + 0ms ARVB (Asymmetric Role Verbosity Budgeting)
 *   Arm 3: bm25_arvb_pres  — Same BM25 + 0ms ARVB + standalone presentation.js (P2/P3/P4/P5, E -> E')
 *
 * Uses ONLY Node built-ins + standalone `app/lib/presentation.js` (ZERO imports from quad_memory/ultra/vault/memory/vector).
 * Supports both DeepSeek and SiliconFlow reader backbones (multi-backbone generalization for SCI Q1).
 *
 * Usage:
 *   node eval/scripts/eval_open_retriever_plugin.js --self-test
 *   node eval/scripts/eval_open_retriever_plugin.js --split dev --dataset all --tag open_bm25_ds --concurrency 10
 *   node eval/scripts/eval_open_retriever_plugin.js --split dev --dataset all --provider siliconflow --reader-model Qwen/Qwen2.5-72B-Instruct --tag open_bm25_qwen72b --concurrency 6
 */
process.env.KEPT_DATE_TZ = 'UTC';

const fs = require('fs');
const path = require('path');

const EVAL_ROOT = path.resolve(__dirname, '..');
const PROJECT_ROOT = path.resolve(EVAL_ROOT, '..');
const PRES_CANDIDATES = [
  path.join(__dirname, '..', 'presentation.js'),
  path.join(PROJECT_ROOT, 'app', 'lib', 'presentation.js')
];
const PRES = require(PRES_CANDIDATES.find(p => fs.existsSync(p)) || PRES_CANDIDATES[1]);

const SPLIT_FILE = path.join(EVAL_ROOT, 'splits', 'disjoint_split_seed20261202.json');
const LME_DATA_PATH = path.join(EVAL_ROOT, 'data', 'longmemeval_s_cleaned.json');
const LOCO_DATA_PATH = path.join(EVAL_ROOT, 'data', 'locomo10.json');
const OUT_ROOT = path.join(EVAL_ROOT, 'results_r1');

const DS_BASE = 'https://api.deepseek.com';
const SF_BASE = 'https://api.siliconflow.cn/v1';
const JUDGE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';
const DS_FLASH_OFFPEAK = { cached_input: 0.02, uncached_input: 1.00, output: 4.00 };

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function stemSimple(w) {
  if (w.length <= 4) return w;
  if (w.endsWith('ation') && w.length > 7) return w.slice(0, -3);
  if (w.endsWith('ing') && w.length > 6) return w.slice(0, -3);
  if (w.endsWith('ies') && w.length > 5) return w.slice(0, -3) + 'y';
  if (w.endsWith('ed') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('es') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 4) return w.slice(0, -1);
  return w;
}

function tokenizeSimple(text) {
  const s = String(text || '').toLowerCase();
  const out = [];
  const words = s.match(/[a-z0-9]+(?:[-'][a-z0-9]+)*/g) || [];
  for (const w of words) if (w.length >= 2) out.push(stemSimple(w));
  return out;
}

function parseIsoDateLoose(raw) {
  const s = String(raw || '').trim();
  const m1 = s.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (m1) return `${m1[1]}-${m1[2].padStart(2, '0')}-${m1[3].padStart(2, '0')}`;
  const months = { january:'01', february:'02', march:'03', april:'04', may:'05', june:'06', july:'07', august:'08', september:'09', october:'10', november:'11', december:'12' };
  const m2 = s.match(/(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December),?\s+(\d{4})/i);
  if (m2) return `${m2[3]}-${months[m2[2].toLowerCase()]}-${m2[1].padStart(2, '0')}`;
  const d = Date.parse(s);
  if (Number.isFinite(d)) return new Date(d).toISOString().slice(0, 10);
  return '';
}

function wilsonCI95(ok, n) {
  if (!n) return [0, 0];
  const z = 1.959963984540054;
  const p = ok / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / denom;
  return [Number(Math.max(0, center - half).toFixed(4)), Number(Math.min(1, center + half).toFixed(4))];
}

function mcnemarExact(aMap, bMap) {
  let b01 = 0, c10 = 0, both1 = 0, both0 = 0;
  for (const [id, okA] of aMap.entries()) {
    if (!bMap.has(id)) continue;
    const okB = bMap.get(id);
    if (okA && okB) both1++;
    else if (!okA && !okB) both0++;
    else if (!okA && okB) b01++;
    else c10++;
  }
  const n = b01 + c10;
  if (n === 0) return { b_rescued: 0, c_regressed: 0, net: 0, chi2_cc: 0, p_approx: 1 };
  const chi2 = Math.pow(Math.max(0, Math.abs(b01 - c10) - 1), 2) / n;
  // Two-sided normal approx p = erfc(sqrt(chi2/2))
  const erfc = (x) => {
    const t = 1 / (1 + 0.5 * Math.abs(x));
    const tau = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? tau : 2 - tau;
  };
  const p = erfc(Math.sqrt(chi2 / 2));
  return { b_rescued: b01, c_regressed: c10, net: b01 - c10, both_ok: both1, both_fail: both0, chi2_cc: Number(chi2.toFixed(4)), p_approx: Number(p.toFixed(6)) };
}

/**
 * Pure Textbook Okapi BM25 Retriever (k1=1.5, b=0.75) over raw conversation turns
 */
class OkapiBM25Index {
  constructor(docs) {
    this.docs = docs;
    this.N = docs.length;
    this.df = new Map();
    this.docTfs = [];
    this.docLens = [];
    let totalLen = 0;
    let uN = 0, uC = 0, aN = 0, aC = 0;
    for (const d of docs) {
      const toks = tokenizeSimple(d.text);
      const tf = new Map();
      for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) || 0) + 1);
      this.docTfs.push(tf);
      this.docLens.push(toks.length);
      totalLen += toks.length;
      const cl = String(d.text || '').length;
      if (d.role === 'assistant') { aN++; aC += cl; }
      else { uN++; uC += cl; }
    }
    this.avgdl = this.N > 0 ? (totalLen / this.N) : 1;
    const uAvg = uN > 0 ? uC / uN : 0;
    const aAvg = aN > 0 ? aC / aN : 0;
    this.roleStats = {
      userAvgChars: Math.round(uAvg),
      asstAvgChars: Math.round(aAvg),
      ratio: uAvg > 0 ? Number((aAvg / uAvg).toFixed(2)) : 0,
      isAsymmetricAssistant: Boolean(aN >= 8 && uN >= 8 && aAvg >= 550 && uAvg > 0 && (aAvg / uAvg) >= 2.0)
    };
  }

  search(query, topK) {
    const qToks = Array.from(new Set(tokenizeSimple(query)));
    const k1 = 1.5, b = 0.75;
    const scored = [];
    for (let i = 0; i < this.N; i++) {
      const tf = this.docTfs[i];
      const dl = this.docLens[i];
      let score = 0;
      for (const qt of qToks) {
        const f = tf.get(qt) || 0;
        if (!f) continue;
        const df = this.df.get(qt) || 0;
        const idf = Math.log(1 + (this.N - df + 0.5) / (df + 0.5));
        score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (dl / this.avgdl))));
      }
      if (score > 0) scored.push({ idx: i, doc: this.docs[i], score });
    }
    scored.sort((a, b2) => b2.score - a.score || a.idx - b2.idx);
    return scored.slice(0, topK || 36);
  }
}

/**
 * Assemble context for the 3 paired arms from the EXACT SAME BM25 candidate list:
 *   - bm25_raw:       standard top-K BM25 turns up to maxTokens
 *   - bm25_arvb:      ARVB (role-asymmetric cap on verbose AI essays, symmetric ±1 neighbor on peer chats)
 *   - bm25_arvb_pres: ARVB + standalone presentation.js (P2 Calendar Math + P3 Counting Ledger + P4 Attribution Guard + P5 Tail)
 */
function assembleOpenContext(bm25Index, query, refIso, arm, maxTokens) {
  const budget = maxTokens || 3600;
  const hits = bm25Index.search(query, 40);
  const qCore = new Set(PRES.extractCoreQueryTokens(query));
  const isAsstRecallQ = /(assistant|recommend|suggest|advice|tips\b|recipe|wrote|explained|you\s+(?:said|told|gave|recommended|suggested|listed|mentioned)|list\s+of|what\s+did\s+you)/i.test(query);
  const useArvb = (arm === 'bm25_arvb' || arm === 'bm25_arvb_pres') && bm25Index.roleStats.isAsymmetricAssistant && !isAsstRecallQ;
  const usePres = arm === 'bm25_arvb_pres';
  const refMs = refIso ? Date.parse(refIso + 'T00:00:00Z') : 0;

  // Prepare candidate items according to arm
  let ordered = hits.map(h => Object.assign({}, h));
  if (useArvb) {
    ordered.sort((a, b) => {
      const sa = a.score + (a.doc.role === 'user' ? 2.5 : 0);
      const sb = b.score + (b.doc.role === 'user' ? 2.5 : 0);
      return sb - sa;
    });
  }

  // Optional standalone presentation.js tail (P2 + P3 + P4)
  const tailBlocks = [];
  if (usePres) {
    const presItems = ordered.slice(0, 28).map(h => ({
      date: h.doc.date,
      text: h.doc.text,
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
  const header = 'Retrieved Conversation Turns (BM25):\n';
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
    const d = h.doc;
    let body = String(d.text || '').replace(/\s+/g, ' ').trim();
    if (useArvb && d.role === 'assistant' && body.length > 460) {
      body = PRES.extractQueryFocusedWindow(body, qCore, 460);
    } else if (!useArvb && body.length > 1500) {
      body = body.slice(0, 1500) + '…';
    }
    const prefix = `- [${d.date || '?'}] ${d.role === 'assistant' ? 'Assistant' : 'User'}: `;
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

function loadKeys() {
  const secPath = path.join(process.env.APPDATA || '', 'yanghua', 'secret.json');
  const sec = fs.existsSync(secPath) ? JSON.parse(fs.readFileSync(secPath, 'utf8')) : {};
  const dec = (v) => String(v || '').startsWith('enc:1:')
    ? Buffer.from(String(v).slice(6), 'base64').toString('utf8')
    : String(v || '');
  return {
    dsKey: process.env.DEEPSEEK_API_KEY || dec(sec.apiKey),
    sfKey: process.env.SILICONFLOW_API_KEY || dec(sec.embedApiKey)
  };
}

async function runPool(items, concurrency, fn) {
  let cursor = 0;
  let fatal = null;
  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, async () => {
    while (true) {
      if (fatal) return;
      const i = cursor++;
      if (i >= items.length) return;
      try { await fn(items[i], i); } catch (e) {
        if (e && (e.status === 402 || e.status === 401)) { fatal = e; return; }
        throw e;
      }
    }
  });
  await Promise.all(workers);
  if (fatal) throw fatal;
}

async function callLLM(baseUrl, apiKey, model, messages, opts) {
  opts = opts || {};
  let delay = 1500;
  for (let a = 0; a < 24; a++) {
    try {
      const body = { model, messages, max_tokens: opts.maxTokens || 2048 };
      if (opts.temperature != null) body.temperature = opts.temperature;
      if (opts.reasoningEffort) body.reasoning_effort = opts.reasoningEffort;
      const resp = await fetch(baseUrl.replace(/\/+$/, '') + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90000)
      });
      if (resp.status === 429 || resp.status >= 500) throw new Error('RETRY_' + resp.status);
      if (!resp.ok) { const e = new Error('HTTP_' + resp.status); e.status = resp.status; throw e; }
      const j = await resp.json();
      const content = String((j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
      return { content, usage: j.usage || {} };
    } catch (e) {
      if ((e && (e.status === 402 || e.status === 401)) || a === 23) throw e;
      await sleep(delay + Math.random() * 1000);
      delay = Math.min(35000, Math.round(delay * 1.4));
    }
  }
}

function buildReaderPrompt(q, ctxText, qDate) {
  const sys = [
    'Answer the question using ONLY the Retrieved Conversation Turns and verified helper blocks below.',
    'If [CPU_VERIFIED_CALENDAR_MATH] is present, verify matching milestone dates and use its exact intervals.',
    'If [STRUCTURED EVIDENCE LEDGER] is present, verify and deduplicate rows before counting or ordering.',
    'If [ATTRIBUTION CHECK] warns that the queried person did not perform the action, or if memory lacks the answer, reply ONLY: "I don\'t have enough information in my memory to answer that."',
    'Output ONLY a concise, accurate final answer (1-2 sentences).'
  ].join('\n');
  return [
    { role: 'system', content: sys },
    { role: 'user', content: `Memory Context:\n${ctxText}${qDate ? '\nQuestion Date: ' + qDate : ''}\n\nQuestion: ${q}\nFinal Answer:` }
  ];
}

function buildJudgePrompt(task, pred) {
  if (task.unanswerable) {
    return [
      { role: 'system', content: 'You are a strict evaluation judge. Answer strictly "yes" or "no".' },
      { role: 'user', content: `I will give you an unanswerable question and a model response. Answer yes if the model correctly identifies it as unanswerable (states it does not know / lacks information / rejects the false premise without fabricating). Otherwise answer no.\n\nQuestion: ${task.question}\nModel Response: ${pred}\n\nAnswer yes or no only:` }
    ];
  }
  if (task.dataset === 'lme') {
    const extra = task.question_type === 'temporal-reasoning'
      ? ' Do not penalize off-by-one errors for number of days.'
      : (task.question_type === 'single-session-preference' ? ' The response is correct as long as it recalls and utilizes the user\'s personal information correctly.' : '');
    return [
      { role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Answer yes if the model response contains the correct answer or equivalent.${extra} Otherwise answer no.\n\nQuestion: ${task.question}\nCorrect Answer: ${task.gold_answer}\nModel Response: ${pred}\n\nAnswer yes or no only:` }
    ];
  }
  return [
    { role: 'system', content: 'You are an impartial factual evaluator for LoCoMo. Answer strictly "yes" or "no".' },
    { role: 'user', content: `Compare Model Response vs Ground-Truth Answer. Answer yes if essential facts match (allowing paraphrasing/equivalent dates). Answer no if missing, wrong, or refused.\n\nQuestion: ${task.question}\nGround-Truth Answer: ${task.gold_answer}\nModel Response: ${pred}\n\nAnswer yes or no only:` }
  ];
}

function runSelfTest() {
  const docs = [
    { date: '2023-05-04', role: 'user', text: 'I graduated from university with a data science degree today.' },
    { date: '2023-05-04', role: 'assistant', text: 'Congratulations! ' + 'Here is generic career advice. '.repeat(35) },
    { date: '2023-05-25', role: 'user', text: 'I attended the AI symposium in Chicago today and met researchers.' },
    { date: '2023-05-25', role: 'assistant', text: 'That sounds great! ' + 'Here are follow-up networking tips. '.repeat(35) }
  ];
  for (let i = 0; i < 8; i++) {
    docs.push({ date: `2023-04-0${i + 1}`, role: 'user', text: `Short user chat #${i}` });
    docs.push({ date: `2023-04-0${i + 1}`, role: 'assistant', text: `Verbose assistant essay #${i}: ` + 'filler words '.repeat(60) });
  }
  const idx = new OkapiBM25Index(docs);
  if (!idx.roleStats.isAsymmetricAssistant) throw new Error('Expected ARVB asymmetric detection');
  const raw = assembleOpenContext(idx, 'How many days passed between my graduation and the AI symposium?', '2023-05-30', 'bm25_raw', 1200);
  const enhanced = assembleOpenContext(idx, 'How many days passed between my graduation and the AI symposium?', '2023-05-30', 'bm25_arvb_pres', 1200);
  if (!enhanced.includes('[CPU_VERIFIED_CALENDAR_MATH') || !enhanced.includes('21 days')) {
    throw new Error('Expected P2 21-day verified math in bm25_arvb_pres');
  }
  if (raw.includes('[CPU_VERIFIED_CALENDAR_MATH')) throw new Error('bm25_raw must not include presentation.js');
  console.log('[PASS] eval_open_retriever_plugin.js self-test passed (0 proprietary imports, ARVB ratio=' + idx.roleStats.ratio + 'x, P2=21d verified)');
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) { runSelfTest(); return; }
  const getArg = (flag, def) => { const i = args.indexOf(flag); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
  const splitName = getArg('--split', 'dev');
  const dataset = getArg('--dataset', 'all');
  const provider = getArg('--provider', 'deepseek');
  const readerModel = getArg('--reader-model', provider === 'siliconflow' ? 'Qwen/Qwen2.5-72B-Instruct' : 'deepseek-flash');
  const readerEffort = getArg('--reader-effort', provider === 'deepseek' ? 'max' : '');
  const tag = getArg('--tag', `open_bm25_${provider}_${splitName}`);
  const concurrency = Math.max(1, Number(getArg('--concurrency', provider === 'siliconflow' ? '6' : '10')));
  const judgeConcurrency = Math.max(1, Number(getArg('--judge-concurrency', '8')));

  const { dsKey, sfKey } = loadKeys();
  const readerBase = provider === 'siliconflow' ? SF_BASE : DS_BASE;
  const readerKey = provider === 'siliconflow' ? sfKey : dsKey;

  const split = JSON.parse(fs.readFileSync(SPLIT_FILE, 'utf8'));
  const splitSec = split['d_' + splitName] || split[splitName] || {};
  const lmeIds = new Set(splitSec.longmemeval_s || splitSec.lme_ids || []);
  const locoIds = new Set(splitSec.locomo || splitSec.locomo_ids || []);

  const tasks = [];
  const bm25ByStore = new Map();

  if (dataset === 'all' || dataset === 'lme') {
    const lmeRaw = JSON.parse(fs.readFileSync(LME_DATA_PATH, 'utf8'));
    lmeRaw.forEach((item, idx) => {
      if (!lmeIds.has(item.question_id)) return;
      const storeKey = `lme_${idx}`;
      if (!bm25ByStore.has(storeKey)) {
        const docs = [];
        (item.haystack_sessions || []).forEach((sess, si) => {
          const dt = parseIsoDateLoose((item.haystack_dates || [])[si]);
          for (const t of sess) docs.push({ date: dt, role: t.role === 'assistant' ? 'assistant' : 'user', text: String(t.content || '') });
        });
        bm25ByStore.set(storeKey, new OkapiBM25Index(docs));
      }
      tasks.push({
        question_id: item.question_id,
        dataset: 'lme',
        storeKey,
        question: item.question,
        question_date: parseIsoDateLoose(item.question_date),
        question_type: item.question_type,
        unanswerable: /_abs$/.test(item.question_id),
        gold_answer: String(item.answer ?? '')
      });
    });
  }

  if (dataset === 'all' || dataset === 'locomo') {
    const locoRaw = JSON.parse(fs.readFileSync(LOCO_DATA_PATH, 'utf8'));
    const catNames = { 1: '1_multi-hop', 2: '2_temporal', 3: '3_open-domain', 4: '4_single-hop', 5: '5_adversarial' };
    locoRaw.forEach((conv, idx) => {
      const storeKey = `loco_${idx}`;
      const matchedQ = (conv.qa || []).map((q, qi) => ({ q, qid: `${conv.sample_id}::q${qi}` })).filter(x => locoIds.has(x.qid));
      if (!matchedQ.length) return;
      if (!bm25ByStore.has(storeKey)) {
        const docs = [];
        const convObj = conv.conversation || {};
        const sKeys = Object.keys(convObj).filter(k => /^session_\d+$/.test(k)).sort((a, b) => Number(a.slice(8)) - Number(b.slice(8)));
        const spkA = convObj.speaker_a || '';
        for (const sk of sKeys) {
          const dt = parseIsoDateLoose(convObj[sk + '_date_time']);
          for (const t of (convObj[sk] || [])) {
            const blip = t.blip_caption ? ` [shared photo: ${t.blip_caption}]` : '';
            docs.push({ date: dt, role: t.speaker === spkA ? 'user' : 'assistant', text: `${t.speaker}: ${t.text}${blip}` });
          }
        }
        bm25ByStore.set(storeKey, new OkapiBM25Index(docs));
      }
      for (const { q, qid } of matchedQ) {
        tasks.push({
          question_id: qid,
          dataset: 'locomo',
          storeKey,
          question: q.question,
          question_date: '',
          question_type: catNames[q.category] || String(q.category),
          unanswerable: Number(q.category) === 5,
          gold_answer: Number(q.category) === 5 ? (q.adversarial_answer || '') : String(q.answer ?? '')
        });
      }
    });
  }

  const runDir = path.join(OUT_ROOT, tag);
  fs.mkdirSync(runDir, { recursive: true });
  const arms = ['bm25_raw', 'bm25_arvb', 'bm25_arvb_pres'];
  const ledger = new PRES.UsageLedger({ ratesRmbPer1M: DS_FLASH_OFFPEAK });
  const gradedByArm = {};

  console.log(`[Open-Retriever BM25 Plug-In] tag=${tag} | tasks=${tasks.length} | reader=${provider}:${readerModel}`);

  // Dedicated semaphore so SiliconFlow Judge never bursts past RPM limits even when DeepSeek reader runs at concurrency 10
  let sfActive = 0;
  const sfWaiters = [];
  const withSfLimit = async (fn) => {
    while (sfActive >= judgeConcurrency) await new Promise(r => sfWaiters.push(r));
    sfActive++;
    try { return await fn(); } finally {
      sfActive--;
      if (sfWaiters.length) sfWaiters.shift()();
    }
  };

  for (const arm of arms) {
    const outPath = path.join(runDir, `${arm}.jsonl`);
    const existing = new Map();
    if (fs.existsSync(outPath)) {
      for (const l of fs.readFileSync(outPath, 'utf8').split('\n').filter(Boolean)) {
        try { const j = JSON.parse(l); existing.set(j.question_id, j); } catch (_) {}
      }
    }
    const todo = tasks.filter(t => !existing.has(t.question_id));
    console.log(`  [Arm ${arm}] cached=${existing.size}, todo=${todo.length}`);
    let doneN = existing.size;
    await runPool(todo, concurrency, async (t) => {
      const idx = bm25ByStore.get(t.storeKey);
      const ctx = assembleOpenContext(idx, t.question, t.question_date, arm, 3600);
      const msgs = buildReaderPrompt(t.question, ctx, t.question_date);
      const res = await callLLM(readerBase, readerKey, readerModel, msgs, {
        maxTokens: provider === 'deepseek' ? 3072 : 256,
        temperature: provider === 'deepseek' ? undefined : 0,
        reasoningEffort: readerEffort || undefined
      });
      if (provider === 'deepseek' && res.usage) ledger.record(arm, res.usage);
      const jRes = await withSfLimit(async () => {
        await sleep(500);
        return await callLLM(SF_BASE, sfKey, JUDGE_MODEL, buildJudgePrompt(t, res.content), { maxTokens: 8, temperature: 0 });
      });
      const correct = /^yes\b/i.test(jRes.content);
      const row = {
        question_id: t.question_id,
        dataset: t.dataset,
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

  // Summarize overall + per-dataset + paired McNemar
  const summary = { tag, finished_at: new Date().toISOString(), reader: `${provider}:${readerModel}`, n: tasks.length, arms: {}, mcnemar: {}, usage_ledger: provider === 'deepseek' ? ledger.summary(tasks.length * arms.length) : null };
  for (const arm of arms) {
    const map = gradedByArm[arm];
    const calc = (ds) => {
      const sub = tasks.filter(t => !ds || t.dataset === ds);
      const ok = sub.filter(t => map.get(t.question_id) && map.get(t.question_id).correct).length;
      return { ok, n: sub.length, acc: Number((ok / Math.max(1, sub.length)).toFixed(4)), ci95: wilsonCI95(ok, sub.length) };
    };
    summary.arms[arm] = { overall: calc(null), lme: calc('lme'), locomo: calc('locomo') };
  }
  const toBoolMap = (arm, ds) => {
    const m = new Map();
    for (const t of tasks) if (!ds || t.dataset === ds) m.set(t.question_id, Boolean(gradedByArm[arm].get(t.question_id) && gradedByArm[arm].get(t.question_id).correct));
    return m;
  };
  summary.mcnemar = {
    overall_raw_vs_arvb: mcnemarExact(toBoolMap('bm25_raw'), toBoolMap('bm25_arvb')),
    overall_raw_vs_arvb_pres: mcnemarExact(toBoolMap('bm25_raw'), toBoolMap('bm25_arvb_pres')),
    lme_raw_vs_arvb_pres: mcnemarExact(toBoolMap('bm25_raw', 'lme'), toBoolMap('bm25_arvb_pres', 'lme')),
    locomo_raw_vs_arvb_pres: mcnemarExact(toBoolMap('bm25_raw', 'locomo'), toBoolMap('bm25_arvb_pres', 'locomo'))
  };
  fs.writeFileSync(path.join(runDir, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log('\n[OPEN-RETRIEVER SUMMARY]\n' + JSON.stringify(summary, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
