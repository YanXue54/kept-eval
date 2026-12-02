#!/usr/bin/env node
'use strict';
/**
 * Standalone Zero-Dependency Dual-Judge Agreement, Cohen's κ & McNemar Analyzer (§11.6 #12')
 *
 * Compatible with:
 *   - Kept graded.jsonl ({ question_id, correct: boolean, dataset?, question_type? })
 *   - Official LongMemEval evaluate_qa.py output ({ question_id, autoeval_label: { label: boolean } })
 *   - Generic boolean JSONL ({ question_id, label / is_correct / verdict })
 *
 * Usage:
 *   node eval/scripts/dual_judge_kappa.js --self-test
 *   node eval/scripts/dual_judge_kappa.js --judge-a qwen_graded.jsonl --judge-b gpt4o_graded.jsonl [--out kappa_report.json]
 */
const assert = require('assert');
const fs = require('fs');

function extractVerdict(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (typeof obj.correct === 'boolean') return obj.correct;
  if (obj.autoeval_label && typeof obj.autoeval_label.label === 'boolean') return obj.autoeval_label.label;
  if (typeof obj.label === 'boolean') return obj.label;
  if (typeof obj.is_correct === 'boolean') return obj.is_correct;
  if (typeof obj.verdict === 'string') return /^yes\b|^true\b|^1$/i.test(obj.verdict.trim());
  return null;
}

function wilsonCI95(ok, n) {
  if (!n || n <= 0) return null;
  const z = 1.959963984540054;
  const p = ok / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / denom;
  return [Number(Math.max(0, center - half).toFixed(4)), Number(Math.min(1, center + half).toFixed(4))];
}

// Complementary error function approximation (Abramowitz & Stegun 7.1.26) for 2-sided normal p-value
function erfc(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}

function interpretKappa(k) {
  if (k == null) return 'undefined';
  if (k >= 0.81) return 'almost_perfect';
  if (k >= 0.61) return 'substantial';
  if (k >= 0.41) return 'moderate';
  if (k >= 0.21) return 'fair';
  if (k >= 0.00) return 'slight';
  return 'poor';
}

function computeAgreement(pairs) {
  let n = 0, yy = 0, yn = 0, ny = 0, nn = 0;
  const disagreements = [];
  const byCat = new Map();

  for (const p of pairs) {
    n++;
    if (p.a && p.b) yy++;
    else if (p.a && !p.b) { yn++; disagreements.push({ question_id: p.id, judge_a: true, judge_b: false, category: p.category || '' }); }
    else if (!p.a && p.b) { ny++; disagreements.push({ question_id: p.id, judge_a: false, judge_b: true, category: p.category || '' }); }
    else nn++;

    const cat = p.category || 'all';
    if (!byCat.has(cat)) byCat.set(cat, { n: 0, yy: 0, yn: 0, ny: 0, nn: 0 });
    const c = byCat.get(cat);
    c.n++;
    if (p.a && p.b) c.yy++;
    else if (p.a && !p.b) c.yn++;
    else if (!p.a && p.b) c.ny++;
    else c.nn++;
  }

  if (n === 0) return { n: 0 };

  const p0 = (yy + nn) / n;
  const pA = (yy + yn) / n;
  const pB = (yy + ny) / n;
  const pe = pA * pB + (1 - pA) * (1 - pB);
  const kappa = (1 - pe) > 1e-12 ? (p0 - pe) / (1 - pe) : (p0 === 1 ? 1 : 0);

  // Fleiss/Cohen standard error approximation for 2x2 kappa
  const se = (1 - pe) > 1e-12 ? Math.sqrt((p0 * (1 - p0)) / (n * (1 - pe) * (1 - pe))) : 0;
  const kappaCi95 = [Number(Math.max(-1, kappa - 1.96 * se).toFixed(4)), Number(Math.min(1, kappa + 1.96 * se).toFixed(4))];

  // McNemar's test with Edwards continuity correction
  const disc = yn + ny;
  const mcnemarChi2 = disc > 0 ? Math.pow(Math.max(0, Math.abs(yn - ny) - 1), 2) / disc : 0;
  const mcnemarP = disc > 0 ? erfc(Math.sqrt(mcnemarChi2 / 2)) : 1.0;

  const perCategory = {};
  for (const [k, c] of [...byCat.entries()].sort((x, y) => x[0].localeCompare(y[0]))) {
    const cp0 = (c.yy + c.nn) / c.n;
    const cpA = (c.yy + c.yn) / c.n;
    const cpB = (c.yy + c.ny) / c.n;
    const cpe = cpA * cpB + (1 - cpA) * (1 - cpB);
    const ck = (1 - cpe) > 1e-12 ? (cp0 - cpe) / (1 - cpe) : (cp0 === 1 ? 1 : 0);
    perCategory[k] = {
      n: c.n,
      judge_a_acc: Number(cpA.toFixed(4)),
      judge_b_acc: Number(cpB.toFixed(4)),
      disagreements: c.yn + c.ny,
      agreement_rate: Number(cp0.toFixed(4)),
      cohens_kappa: Number(ck.toFixed(4))
    };
  }

  return {
    n,
    judge_a_ok: yy + yn,
    judge_a_acc: Number(pA.toFixed(4)),
    judge_a_wilson_ci95: wilsonCI95(yy + yn, n),
    judge_b_ok: yy + ny,
    judge_b_acc: Number(pB.toFixed(4)),
    judge_b_wilson_ci95: wilsonCI95(yy + ny, n),
    acc_delta_a_minus_b: Number((pA - pB).toFixed(4)),
    confusion_matrix: { both_yes: yy, a_yes_b_no: yn, a_no_b_yes: ny, both_no: nn },
    agreement_count: yy + nn,
    disagreement_count: yn + ny,
    agreement_rate: Number(p0.toFixed(4)),
    cohens_kappa: Number(kappa.toFixed(4)),
    cohens_kappa_ci95: kappaCi95,
    kappa_interpretation: interpretKappa(kappa),
    mcnemar_chi2: Number(mcnemarChi2.toFixed(4)),
    mcnemar_p_value: Number(mcnemarP.toFixed(6)),
    by_category: perCategory,
    disagreement_ids: disagreements
  };
}

function loadGradedMap(filePath) {
  const map = new Map();
  for (const ln of fs.readFileSync(filePath, 'utf8').split(/\r?\n/).filter(Boolean)) {
    const o = JSON.parse(ln);
    if (!o || !o.question_id) continue;
    const v = extractVerdict(o);
    if (v != null) map.set(o.question_id, { ok: v, category: o.question_type || (o.category != null ? String(o.category) : '') });
  }
  return map;
}

function runSelfTest() {
  // Textbook 2x2 kappa test: yy=45, yn=5, ny=5, nn=45 -> p0=0.90, pe=0.50, kappa=(0.9-0.5)/(1-0.5)=0.80
  const pairs = [];
  for (let i = 0; i < 45; i++) pairs.push({ id: 'yy' + i, a: true, b: true, category: 'c1' });
  for (let i = 0; i < 5; i++) pairs.push({ id: 'yn' + i, a: true, b: false, category: 'c1' });
  for (let i = 0; i < 5; i++) pairs.push({ id: 'ny' + i, a: false, b: true, category: 'c2' });
  for (let i = 0; i < 45; i++) pairs.push({ id: 'nn' + i, a: false, b: false, category: 'c2' });
  const r = computeAgreement(pairs);
  assert.strictEqual(r.n, 100);
  assert.strictEqual(r.disagreement_count, 10);
  assert.strictEqual(r.cohens_kappa, 0.8);
  assert.strictEqual(r.kappa_interpretation, 'substantial');
  assert.strictEqual(extractVerdict({ autoeval_label: { label: true } }), true);
  assert.strictEqual(extractVerdict({ autoeval_label: { label: false } }), false);
  console.log('[PASS] dual_judge_kappa.js self-test passed (textbook kappa=0.8000, official evaluate_qa.py schema OK)');
}

function main() {
  const argv = process.argv.slice(2);
  let fileA = '', fileB = '', outPath = '';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--self-test') return runSelfTest();
    if (argv[i] === '--judge-a') fileA = argv[++i];
    else if (argv[i] === '--judge-b') fileB = argv[++i];
    else if (argv[i] === '--out') outPath = argv[++i];
  }
  if (!fileA || !fileB) {
    console.log('Usage: node dual_judge_kappa.js --judge-a <a.jsonl> --judge-b <b.jsonl> [--out report.json]');
    console.log('       node dual_judge_kappa.js --self-test');
    process.exit(1);
  }
  const mapA = loadGradedMap(fileA);
  const mapB = loadGradedMap(fileB);
  const pairs = [];
  for (const [id, va] of mapA.entries()) {
    if (!mapB.has(id)) continue;
    const vb = mapB.get(id);
    pairs.push({ id, a: va.ok, b: vb.ok, category: va.category || vb.category });
  }
  const report = computeAgreement(pairs);
  if (outPath) fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify(Object.assign({}, report, { disagreement_ids: `(${report.disagreement_ids ? report.disagreement_ids.length : 0} items)` }), null, 2));
}

if (require.main === module) main();
module.exports = { computeAgreement, extractVerdict, wilsonCI95 };
