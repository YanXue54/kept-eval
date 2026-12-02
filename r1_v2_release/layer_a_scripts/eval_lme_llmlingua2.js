'use strict';
/**
 * Phase 2 Experiment P2-3 (Stage B): Evaluate LLMLingua-2 compressed prompts on LME D_test (n = 400)
 * Supports:
 *   node eval_lme_llmlingua2.js              -> Default whole-prompt LLMLingua-2 (compressed_400.jsonl)
 *   node eval_lme_llmlingua2.js --structured -> Header-Preserved Structured LLMLingua-2 (compressed_structured_400.jsonl)
 * Identical reader (DeepSeek-Flash reasoning_effort=max) and judge (Qwen/Qwen2.5-72B-Instruct)
 * as eval_open_dense_plugin.js. Decouples Stage 1 (DeepSeek answers) and Stage 2 (Qwen2.5-72B judging)
 * with full resume caching and HTTP/1.1 transport.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = 'c:/Users/yx/projects/yanghua';
const R1 = path.join(ROOT, 'eval', 'results_r1');
const PRES = require(path.join(ROOT, 'app', 'lib', 'presentation.js'));
const LME_DATA_PATH = path.join(ROOT, 'eval', 'data', 'longmemeval_s_cleaned.json');
const OUT_DIR = path.join(R1, 'open_dense_bge_m3_llmlingua2');

const IS_STRUCT = process.argv.includes('--structured');
const COMP_PATH = path.join(OUT_DIR, IS_STRUCT ? 'compressed_structured_400.jsonl' : 'compressed_400.jsonl');
const ANS_PATH = path.join(OUT_DIR, IS_STRUCT ? 'dense_llmlingua2_structured_answers.jsonl' : 'dense_llmlingua2_answers.jsonl');
const OUT_PATH = path.join(OUT_DIR, IS_STRUCT ? 'dense_llmlingua2_structured.jsonl' : 'dense_llmlingua2.jsonl');
const SUM_PATH = path.join(OUT_DIR, IS_STRUCT ? 'summary_structured.json' : 'summary.json');
const STATS_PATH = path.join(OUT_DIR, IS_STRUCT ? 'compression_structured_stats.json' : 'compression_stats.json');
const ARM_NAME = IS_STRUCT ? 'dense_llmlingua2_structured' : 'dense_llmlingua2';

const DS_BASE = 'https://api.deepseek.com';
const SF_BASE = 'https://api.siliconflow.cn/v1';
const JUDGE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';
const DS_RATES_OFFPEAK = { cached_input: 0.02, uncached_input: 1.00, output: 4.00 };

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function loadKeys() {
  const sec = JSON.parse(fs.readFileSync(path.join(process.env.APPDATA || '', 'yanghua', 'secret.json'), 'utf8'));
  const dec = v => String(v || '').startsWith('enc:1:') ? Buffer.from(String(v).slice(6), 'base64').toString('utf8') : String(v || '');
  return { dsKey: process.env.DEEPSEEK_API_KEY || dec(sec.apiKey), sfKey: process.env.SILICONFLOW_API_KEY || dec(sec.embedApiKey) };
}
function parseIsoDateLoose(raw) {
  const m = String(raw || '').trim().match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : String(raw || '').slice(0, 10);
}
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
  for (const id of aMap.keys()) {
    if (!bMap.has(id)) continue;
    const okA = !!aMap.get(id), okB = !!bMap.get(id);
    if (!okA && okB) b++; else if (okA && !okB) c++; else if (okA && okB) bo++; else bf++;
  }
  const d = b + c;
  const chi2 = d ? Math.pow(Math.max(0, Math.abs(b - c) - 1), 2) / d : 0;
  return { b_rescued: b, c_regressed: c, net: b - c, both_ok: bo, both_fail: bf, chi2_cc: +chi2.toFixed(4), p_exact: binomP(b, c) };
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
  return [{ role: 'system', content: sys }, { role: 'user', content: `${context}${qDate}\n\nQuestion: ${question}\nFinal Answer:` }];
}
function buildJudgePrompt(task, pred) {
  if (task.unanswerable) {
    return [{ role: 'system', content: 'You are a strict evaluation judge. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Unanswerable Question: ${task.question}\nModel Response: ${pred}\n\nDoes the model correctly abstain or state it does not have enough information without fabricating an answer? Answer yes or no only:` }];
  }
  if (task.question_type === 'temporal-reasoning') {
    return [{ role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Question: ${task.question}\nCorrect Answer: ${task.gold_answer}\nModel Response: ${pred}\n\nAllow off-by-one errors for day/week/month counts and equivalent date formats. Is the response correct? Answer yes or no only:` }];
  }
  if (task.question_type === 'knowledge-update') {
    return [{ role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Question: ${task.question}\nCorrect Answer: ${task.gold_answer}\nModel Response: ${pred}\n\nIf the response includes earlier info alongside the correct updated answer, answer yes. Is the response correct? Answer yes or no only:` }];
  }
  if (task.question_type === 'single-session-preference') {
    return [{ role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
      { role: 'user', content: `Question: ${task.question}\nRubric: ${task.gold_answer}\nModel Response: ${pred}\n\nDoes the response accurately recall and apply the user's relevant personal preference from the rubric? Answer yes or no only:` }];
  }
  return [{ role: 'system', content: 'You are an impartial evaluator for LongMemEval. Answer strictly "yes" or "no".' },
    { role: 'user', content: `Question: ${task.question}\nCorrect Answer: ${task.gold_answer}\nModel Response: ${pred}\n\nAnswer yes if the response contains or is equivalent to the correct answer. Answer yes or no only:` }];
}
function postJsonH1(urlStr, headers, bodyObj, timeoutMs) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const data = Buffer.from(JSON.stringify(bodyObj), 'utf8');
    const req = https.request({
      hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: 'POST',
      headers: { ...headers, 'Content-Length': data.length, Connection: 'close' },
      timeout: timeoutMs || 120000
    }, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode || 0, text: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('timeout', () => req.destroy(new Error('TIMEOUT')));
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}
async function callLLM(baseUrl, apiKey, model, messages, opts) {
  let delay = 1200;
  for (let a = 0; a < 60; a++) {
    try {
      const payload = { model, messages, max_tokens: opts.maxTokens || 2048 };
      if (opts.reasoningEffort) payload.reasoning_effort = opts.reasoningEffort;
      if (opts.temperature !== undefined) payload.temperature = opts.temperature;
      const resp = await postJsonH1(`${baseUrl}/chat/completions`, { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }, payload, 120000);
      if (resp.status === 402 || resp.status === 403) throw new Error('FATAL_BILLING_' + resp.status);
      if (resp.status === 429 || resp.status >= 500) throw new Error('RETRY_' + resp.status);
      if (resp.status < 200 || resp.status >= 300) throw new Error('HTTP_' + resp.status + ':' + resp.text.slice(0, 120));
      const j = JSON.parse(resp.text);
      const msg = j?.choices?.[0]?.message || {};
      return { content: String(msg.content || '').trim(), usage: j?.usage || {} };
    } catch (e) {
      if (String(e.message || '').startsWith('FATAL_BILLING_')) throw e;
      if (a === 59) throw e;
      await sleep(delay + Math.random() * 1200);
      delay = Math.min(45000, Math.round(delay * 1.35));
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
  const { dsKey, sfKey } = loadKeys();
  const lmeMap = new Map(JSON.parse(fs.readFileSync(LME_DATA_PATH, 'utf8')).map(x => [x.question_id, x]));
  const compLines = fs.readFileSync(COMP_PATH, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x));
  if (compLines.length !== 400) throw new Error(`Expected 400 compressed prompts, found ${compLines.length}`);

  const graded = new Map();
  if (fs.existsSync(OUT_PATH)) {
    for (const ln of fs.readFileSync(OUT_PATH, 'utf8').split('\n').filter(Boolean)) {
      try { const o = JSON.parse(ln); graded.set(o.question_id, o); } catch {}
    }
  }
  const answers = new Map();
  for (const [k, v] of graded.entries()) answers.set(k, v.answer);
  if (fs.existsSync(ANS_PATH)) {
    for (const ln of fs.readFileSync(ANS_PATH, 'utf8').split('\n').filter(Boolean)) {
      try { const o = JSON.parse(ln); answers.set(o.question_id, o.answer); } catch {}
    }
  }

  const ledger = new PRES.UsageLedger({ ratesRmbPer1M: DS_RATES_OFFPEAK });
  const todoAns = compLines.filter(c => !answers.has(c.question_id));
  console.log(`[${ARM_NAME} | Stage 1 DeepSeek-Flash] cached=${answers.size}, todo=${todoAns.length}`);
  let doneAns = answers.size;
  await runPool(todoAns, 14, async c => {
    const it = lmeMap.get(c.question_id);
    const ans = await callLLM(DS_BASE, dsKey, 'deepseek-flash', buildReaderPrompt(it.question, c.context, parseIsoDateLoose(it.question_date)), { maxTokens: 2048, reasoningEffort: 'max' });
    if (ans.usage) ledger.record(ARM_NAME, ans.usage);
    answers.set(c.question_id, ans.content);
    fs.appendFileSync(ANS_PATH, JSON.stringify({ question_id: c.question_id, answer: ans.content }) + '\n', 'utf8');
    doneAns++;
    if (doneAns % 50 === 0 || doneAns === 400) console.log(`  [${ARM_NAME} | Answer] ${doneAns}/400`);
  });

  const todoGrade = compLines.filter(c => !graded.has(c.question_id));
  console.log(`[${ARM_NAME} | Stage 2 Qwen2.5-72B Judge] cached=${graded.size}, todo=${todoGrade.length}`);
  let doneG = graded.size;
  await runPool(todoGrade, 6, async c => {
    const it = lmeMap.get(c.question_id);
    const task = {
      question_id: it.question_id, question: it.question, question_date: parseIsoDateLoose(it.question_date),
      question_type: it.question_type, unanswerable: /_abs$/.test(it.question_id), gold_answer: String(it.answer ?? '')
    };
    const pred = answers.get(c.question_id) || '';
    const jdg = await callLLM(SF_BASE, sfKey, JUDGE_MODEL, buildJudgePrompt(task, pred), { maxTokens: 8, temperature: 0 });
    const correct = /^yes\b/i.test(jdg.content);
    const rec = { question_id: task.question_id, dataset: 'lme', question_type: task.question_type, arm: ARM_NAME, correct, ctx_chars: c.context.length, comp_bpe: c.comp_bpe_tokens, compress_ms: c.compress_ms, answer: pred };
    fs.appendFileSync(OUT_PATH, JSON.stringify(rec) + '\n', 'utf8');
    graded.set(task.question_id, rec);
    doneG++;
    if (doneG % 50 === 0 || doneG === 400) {
      const okNow = [...graded.values()].filter(x => x.correct).length;
      console.log(`  [${ARM_NAME} | Grade] ${doneG}/400 ok=${okNow} (${(100 * okNow / doneG).toFixed(2)}%)`);
    }
  });

  const mLing = new Map([...graded.values()].map(x => [x.question_id, !!x.correct]));
  const ok = [...mLing.values()].filter(Boolean).length;
  const byType = {};
  for (const o of graded.values()) {
    const k = o.question_type || 'unknown';
    if (!byType[k]) byType[k] = { ok: 0, n: 0 };
    byType[k].n++; if (o.correct) byType[k].ok++;
  }
  for (const k of Object.keys(byType)) byType[k].acc = +(byType[k].ok / byType[k].n).toFixed(4);

  const loadBool = p => {
    const m = new Map();
    for (const ln of fs.readFileSync(p, 'utf8').split('\n').filter(Boolean)) { const o = JSON.parse(ln); m.set(o.question_id, !!o.correct); }
    return m;
  };
  const mRaw = loadBool(path.join(R1, 'open_dense_bge_m3_deepseek_test_lme', 'dense_raw.jsonl'));
  const mArvb = loadBool(path.join(R1, 'open_dense_bge_m3_deepseek_test_lme', 'dense_arvb.jsonl'));
  const mSym = loadBool(path.join(R1, 'open_dense_bge_m3_sym_qwindow', 'dense_sym_qwindow_460.jsonl'));
  const mF3 = loadBool(path.join(R1, 'tier2_causal_split_and_repeats', 'factor_f3_role_boost_only.jsonl'));
  const compStats = fs.existsSync(STATS_PATH) ? JSON.parse(fs.readFileSync(STATS_PATH, 'utf8')) : {};

  const summary = {
    benchmark: `LongMemEval_S D_test (n = 400) External Neural Baseline: ${IS_STRUCT ? 'LLMLingua-2 (Structured / Header-Preserved)' : 'LLMLingua-2 (Default Whole-Prompt)'}`,
    n: 400,
    compression_stats: compStats,
    arm: { ok, n: 400, acc: +(ok / 400).toFixed(4), ci95: wilsonCI95(ok, 400), by_type: byType },
    mcnemar: {
      raw_vs_llmlingua2: mcnemar(mRaw, mLing),
      llmlingua2_vs_sym: mcnemar(mLing, mSym),
      llmlingua2_vs_f3: mcnemar(mLing, mF3),
      llmlingua2_vs_full_arvb: mcnemar(mLing, mArvb)
    },
    usage_ledger: ledger.summary()
  };
  fs.writeFileSync(SUM_PATH, JSON.stringify(summary, null, 2), 'utf8');
  console.log(`\n=== ${ARM_NAME.toUpperCase()} EVALUATION COMPLETE ===`);
  console.log(JSON.stringify(summary, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
