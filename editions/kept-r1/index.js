'use strict';
/**
 * Kept R1（省钱日用版 · 低成本单轮防幻觉，适合个人日常聊天 / 伴侣 / 角色扮演）
 * Layer A Post-Retrieval Conditioning Preset (Zero External Dependencies, Pure CPU ~2.5 ms)
 *
 * Designed for individual users who want:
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

const KEPT_R1_DEFAULTS = Object.freeze({
  edition: 'Kept R1 (省钱日用版 / Budget Daily-Chat Preset)',
  maxTokens: 1200,                  // Tight anti-hallucination budget (recommended 900-1800)
  windowChars: 460,
  alpha: 1.15,
  delta: 2.5,
  gamma: 0.03,
  packPolicy: 'break',              // Rank-strict packing: lowest token usage
  reverseSkewPolicy: 'safe_bypass', // Set 'sym_qwindow' if feeding verbose coding-agent tool_result logs
  header: '=== RETRIEVED MEMORY ==='
});

/**
 * Kept R1（省钱日用版）— Condition retrieved turns for low-cost daily chat (BM25 or hybrid turn list).
 */
function conditionKeptR1(turns, query, userOpts = {}) {
  const maxTokens = Number.isFinite(Number(userOpts.maxTokens)) ? Number(userOpts.maxTokens) : KEPT_R1_DEFAULTS.maxTokens;
  const result = runARVB(turns, query, {
    retrieverType: userOpts.retrieverType || 'bm25',
    maxTokens,
    windowChars: userOpts.windowChars || KEPT_R1_DEFAULTS.windowChars,
    alpha: KEPT_R1_DEFAULTS.alpha,
    delta: KEPT_R1_DEFAULTS.delta,
    gamma: KEPT_R1_DEFAULTS.gamma,
    packPolicy: KEPT_R1_DEFAULTS.packPolicy,
    corpusStats: userOpts.corpusStats || null,
    forceBypassGate: false, // Locked OFF in Kept R1 to prevent misuse on balanced/reverse logs
    reverseSkewPolicy: userOpts.reverseSkewPolicy || KEPT_R1_DEFAULTS.reverseSkewPolicy,
    header: userOpts.header !== undefined ? userOpts.header : KEPT_R1_DEFAULTS.header,
    tail: '', // Exploratory presentation.js disabled in Kept R1 for prefix-cache stability
    tokenizer: userOpts.tokenizer || defaultEstimateTokens
  });

  result.meta.edition = KEPT_R1_DEFAULTS.edition;
  if (maxTokens > 2400) {
    result.meta.warnings.push(
      `Kept R1（省钱日用版）提示: maxTokens=${maxTokens} 超出日常聊天建议范围 (900-1800)；如需多会话冲榜高召回请换用 editions/kept-r1-plus（Kept R1+ 冲榜实验版）。`
    );
  }
  if (userOpts.forceBypassGate) {
    result.meta.warnings.push(
      'Kept R1（省钱日用版）已忽略 forceBypassGate=true：语料安全门控保持锁开，防止误伤平衡对话或编程代理日志。'
    );
  }
  return result;
}

/**
 * Kept R1（省钱日用版）— Condition top-K retrieved dense sessions for low-cost daily chat.
 */
function conditionDenseKeptR1(sessions, query, userOpts = {}) {
  const flat = flattenDenseSessions(sessions);
  return conditionKeptR1(flat, query, { ...userOpts, retrieverType: 'dense' });
}

module.exports = {
  KEPT_R1_DEFAULTS,
  conditionKeptR1,
  conditionDenseKeptR1,
  // Backward-compatible aliases
  conditionBudget: conditionKeptR1,
  conditionDenseBudget: conditionDenseKeptR1,
  computeCorpusStats
};
