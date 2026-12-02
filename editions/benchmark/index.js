'use strict';
/**
 * Kept Layer A — Benchmark Edition (冲榜版 · High-Recall Multi-Session QA & Leaderboard)
 *
 * Designed for LongMemEval / LoCoMo / multi-session synthesis evaluations and maximum recall:
 *   1. Wider default hard budget (maxTokens = 3,600; supports up to 6,000)
 *   2. skip-to-fit packing policy (97.42% micro gold-turn survival / 96.80% all-gold completeness)
 *   3. Validated ARVB defaults (alpha=1.15, delta=2.5, gamma=0.03, L=460, corpus safety gate ON)
 *   4. Optional opt-in experimental presentation.js scaffolds (default OFF; empirically non-significant
 *      marginal lift p = 0.137-0.807, explicitly flagged as exploratory)
 *
 * License: CC BY-NC 4.0 (Non-Commercial Research & Personal Non-Commercial Use Only / 严禁商用).
 * See ../../LICENSE for full terms. Commercial use requires written authorization (yxue96753@gmail.com).
 */

const fs = require('fs');
const path = require('path');
const {
  runARVB,
  flattenDenseSessions,
  computeCorpusStats,
  defaultEstimateTokens
} = require('../core/arvb_engine.js');

const BENCHMARK_DEFAULTS = Object.freeze({
  edition: 'benchmark',
  maxTokens: 3600,                // Matches Table 7 open-retriever benchmark setting
  windowChars: 460,
  alpha: 1.15,
  delta: 2.5,
  gamma: 0.03,
  packPolicy: 'skip-to-fit',      // Maximizes distinct sessions & all-gold completeness (Table 4)
  reverseSkewPolicy: 'safe_bypass',
  experimentalPresentation: false,
  header: '=== RETRIEVED DIALOGUE MEMORY ==='
});

function buildOptionalPresentationTail(turns, query, maxTailTokens) {
  const presPath = path.join(__dirname, '..', '..', 'r1_v2_release', 'presentation.js');
  if (!fs.existsSync(presPath)) return '';
  const PRES = require(presPath);
  if (typeof PRES.buildPresentationContext !== 'function') return '';
  try {
    const out = PRES.buildPresentationContext({
      query,
      l0Turns: turns.map((t, i) => ({
        id: `t_${i}`,
        role: t.role,
        text: t.text ?? t.content ?? '',
        date: t.date || ''
      })),
      maxPresTokens: maxTailTokens
    });
    return typeof out === 'string' ? out : (out && out.tail ? out.tail : '');
  } catch {
    return '';
  }
}

/**
 * Condition retrieved turns for high-recall multi-session benchmarks (BM25 or hybrid turn list).
 *
 * @param {Array<{role:string, text?:string, content?:string, score?:number, date?:string}>} turns
 * @param {string} query
 * @param {object} [userOpts]
 */
function conditionBenchmark(turns, query, userOpts = {}) {
  const maxTokens = Number.isFinite(Number(userOpts.maxTokens)) ? Number(userOpts.maxTokens) : BENCHMARK_DEFAULTS.maxTokens;
  const useExpPres = Boolean(userOpts.experimentalPresentation);
  const presCap = useExpPres ? Math.floor(maxTokens * 0.22) : 0;
  const tail = useExpPres ? buildOptionalPresentationTail(turns, query, presCap) : '';

  const result = runARVB(turns, query, {
    retrieverType: userOpts.retrieverType || 'bm25',
    maxTokens,
    windowChars: userOpts.windowChars || BENCHMARK_DEFAULTS.windowChars,
    alpha: userOpts.alpha ?? BENCHMARK_DEFAULTS.alpha,
    delta: userOpts.delta ?? BENCHMARK_DEFAULTS.delta,
    gamma: userOpts.gamma ?? BENCHMARK_DEFAULTS.gamma,
    packPolicy: userOpts.packPolicy || BENCHMARK_DEFAULTS.packPolicy,
    corpusStats: userOpts.corpusStats || null,
    forceBypassGate: Boolean(userOpts.forceBypassGate),
    reverseSkewPolicy: userOpts.reverseSkewPolicy || BENCHMARK_DEFAULTS.reverseSkewPolicy,
    header: userOpts.header !== undefined ? userOpts.header : BENCHMARK_DEFAULTS.header,
    tail,
    tokenizer: userOpts.tokenizer || defaultEstimateTokens
  });

  result.meta.edition = 'benchmark';
  result.meta.experimentalPresentation = useExpPres;

  if (useExpPres) {
    result.meta.warnings.push(
      'Experimental presentation.js enabled: marginal gains were not statistically significant in controlled trials (p = 0.137-0.807); keep OFF if you only want validated ARVB.'
    );
  }
  if (userOpts.workload === 'daily_chat') {
    result.meta.warnings.push(
      'Misuse guard: Benchmark Edition uses ~3x more tokens per turn than Budget Edition and lowers adversarial refusal stability. Switch to editions/budget for daily personal chat.'
    );
  }
  return result;
}

/**
 * Condition top-K retrieved dense sessions for high-recall benchmarks (e.g. LongMemEval BGE-M3).
 *
 * @param {Array<{score?:number, date?:string, turns:Array<{role:string, text?:string, content?:string}>}>} sessions
 * @param {string} query
 * @param {object} [userOpts]
 */
function conditionDenseBenchmark(sessions, query, userOpts = {}) {
  const flat = flattenDenseSessions(sessions);
  return conditionBenchmark(flat, query, { ...userOpts, retrieverType: 'dense' });
}

module.exports = {
  BENCHMARK_DEFAULTS,
  conditionBenchmark,
  conditionDenseBenchmark,
  computeCorpusStats
};
