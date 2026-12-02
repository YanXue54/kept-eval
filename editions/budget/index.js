'use strict';
/**
 * Kept Layer A — Budget Edition (省钱版 · Daily Personal Chat & Anti-Hallucination)
 *
 * Designed for individual users running daily AI chat, companion/roleplay assistants,
 * or low-cost local memory setups who want:
 *   1. Lowest API spend (default hard budget <= 1,200 tokens, single-pass, 0 controller LLM calls)
 *   2. Higher adversarial refusal / anti-hallucination safety (no wide distractor flooding)
 *   3. Byte-stable prompt formatting for maximum server-side prefix cache hit rates
 *   4. Automatic corpus-adaptive safety gate (never corrupts balanced chat or coding-agent logs)
 *
 * License: CC BY-NC 4.0 (Non-Commercial Research & Personal Non-Commercial Use Only / 严禁商用).
 * See ../../LICENSE for full terms. Commercial use requires written authorization (yxue96753@gmail.com).
 */

const {
  runARVB,
  flattenDenseSessions,
  computeCorpusStats,
  defaultEstimateTokens
} = require('../core/arvb_engine.js');

const BUDGET_DEFAULTS = Object.freeze({
  edition: 'budget',
  maxTokens: 1200,                // Tight anti-hallucination budget (recommended 900-1800)
  windowChars: 460,
  alpha: 1.15,
  delta: 2.5,
  gamma: 0.03,
  packPolicy: 'break',            // Rank-strict packing: lowest token usage
  reverseSkewPolicy: 'safe_bypass', // Set 'sym_qwindow' if feeding verbose coding-agent tool_result logs
  header: '=== RETRIEVED MEMORY ==='
});

/**
 * Condition retrieved turns for low-cost daily chat (BM25 or hybrid turn list).
 *
 * @param {Array<{role:string, text?:string, content?:string, score?:number, date?:string}>} turns
 * @param {string} query
 * @param {object} [userOpts]
 */
function conditionBudget(turns, query, userOpts = {}) {
  const maxTokens = Number.isFinite(Number(userOpts.maxTokens)) ? Number(userOpts.maxTokens) : BUDGET_DEFAULTS.maxTokens;
  const result = runARVB(turns, query, {
    retrieverType: userOpts.retrieverType || 'bm25',
    maxTokens,
    windowChars: userOpts.windowChars || BUDGET_DEFAULTS.windowChars,
    alpha: BUDGET_DEFAULTS.alpha,
    delta: BUDGET_DEFAULTS.delta,
    gamma: BUDGET_DEFAULTS.gamma,
    packPolicy: BUDGET_DEFAULTS.packPolicy,
    corpusStats: userOpts.corpusStats || null,
    forceBypassGate: false, // Locked OFF in Budget Edition to prevent misuse on balanced/reverse logs
    reverseSkewPolicy: userOpts.reverseSkewPolicy || BUDGET_DEFAULTS.reverseSkewPolicy,
    header: userOpts.header !== undefined ? userOpts.header : BUDGET_DEFAULTS.header,
    tail: '', // Exploratory presentation.js disabled by default in Budget Edition for prefix-cache stability
    tokenizer: userOpts.tokenizer || defaultEstimateTokens
  });

  result.meta.edition = 'budget';
  if (maxTokens > 2400) {
    result.meta.warnings.push(
      `Budget Edition notice: maxTokens=${maxTokens} exceeds recommended daily-chat range (900-1800). For wide multi-session recall, consider editions/benchmark instead.`
    );
  }
  if (userOpts.forceBypassGate) {
    result.meta.warnings.push(
      'Budget Edition ignored forceBypassGate=true: corpus safety gate stays locked ON to protect balanced and coding-agent logs.'
    );
  }
  return result;
}

/**
 * Condition top-K retrieved dense sessions for low-cost daily chat.
 *
 * @param {Array<{score?:number, date?:string, turns:Array<{role:string, text?:string, content?:string}>}>} sessions
 * @param {string} query
 * @param {object} [userOpts]
 */
function conditionDenseBudget(sessions, query, userOpts = {}) {
  const flat = flattenDenseSessions(sessions);
  return conditionBudget(flat, query, { ...userOpts, retrieverType: 'dense' });
}

module.exports = {
  BUDGET_DEFAULTS,
  conditionBudget,
  conditionDenseBudget,
  computeCorpusStats
};
