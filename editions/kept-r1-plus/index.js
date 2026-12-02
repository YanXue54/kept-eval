'use strict';
/**
 * Kept R1+（冲榜实验版 · 宽预算多会话高召回，适合 LongMemEval / 复杂多跳评测与实验冲分）
 * Layer A Post-Retrieval Conditioning Preset (Zero External Dependencies, Pure CPU ~2.5-4.5 ms)
 *
 * Designed for high-recall multi-session QA, academic benchmarks, and experimental exploration:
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

const KEPT_R1_PLUS_DEFAULTS = Object.freeze({
  edition: 'Kept R1+ (冲榜实验版 / Benchmark & Experimental Preset)',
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
 * Kept R1+（冲榜实验版）— Condition retrieved turns for high-recall benchmarks & experiments.
 */
function conditionKeptR1Plus(turns, query, userOpts = {}) {
  const maxTokens = Number.isFinite(Number(userOpts.maxTokens)) ? Number(userOpts.maxTokens) : KEPT_R1_PLUS_DEFAULTS.maxTokens;
  const useExpPres = Boolean(userOpts.experimentalPresentation);
  const presCap = useExpPres ? Math.floor(maxTokens * 0.22) : 0;
  const tail = useExpPres ? buildOptionalPresentationTail(turns, query, presCap) : '';

  const result = runARVB(turns, query, {
    retrieverType: userOpts.retrieverType || 'bm25',
    maxTokens,
    windowChars: userOpts.windowChars || KEPT_R1_PLUS_DEFAULTS.windowChars,
    alpha: userOpts.alpha ?? KEPT_R1_PLUS_DEFAULTS.alpha,
    delta: userOpts.delta ?? KEPT_R1_PLUS_DEFAULTS.delta,
    gamma: userOpts.gamma ?? KEPT_R1_PLUS_DEFAULTS.gamma,
    packPolicy: userOpts.packPolicy || KEPT_R1_PLUS_DEFAULTS.packPolicy,
    corpusStats: userOpts.corpusStats || null,
    forceBypassGate: Boolean(userOpts.forceBypassGate),
    reverseSkewPolicy: userOpts.reverseSkewPolicy || KEPT_R1_PLUS_DEFAULTS.reverseSkewPolicy,
    header: userOpts.header !== undefined ? userOpts.header : KEPT_R1_PLUS_DEFAULTS.header,
    tail,
    tokenizer: userOpts.tokenizer || defaultEstimateTokens
  });

  result.meta.edition = KEPT_R1_PLUS_DEFAULTS.edition;
  result.meta.experimentalPresentation = useExpPres;

  if (useExpPres) {
    result.meta.warnings.push(
      'Kept R1+（冲榜实验版）提示：已开启探索性 presentation.js（对照实验中边际增益 p = 0.137-0.807 未达显著，仅建议实验对比使用）。'
    );
  }
  if (userOpts.workload === 'daily_chat') {
    result.meta.warnings.push(
      '防误用告警：Kept R1+（冲榜实验版）单轮 Token 消耗约为 Kept R1 的 3 倍且对抗拒答略低；日常高频聊天请改用 editions/kept-r1（Kept R1 省钱日用版）。'
    );
  }
  return result;
}

/**
 * Kept R1+（冲榜实验版）— Condition top-K dense sessions for high-recall benchmarks & experiments.
 */
function conditionDenseKeptR1Plus(sessions, query, userOpts = {}) {
  const flat = flattenDenseSessions(sessions);
  return conditionKeptR1Plus(flat, query, { ...userOpts, retrieverType: 'dense' });
}

module.exports = {
  KEPT_R1_PLUS_DEFAULTS,
  conditionKeptR1Plus,
  conditionDenseKeptR1Plus,
  // Backward-compatible aliases
  conditionBenchmark: conditionKeptR1Plus,
  conditionDenseBenchmark: conditionDenseKeptR1Plus,
  computeCorpusStats
};
