'use strict';
/**
 * ARVB-Lite（Layer A 省钱日用版 · 对标 Kept R1 思路：低预算 ≤1,200 tok、单轮防幻觉、零写入开销）
 *
 * Complete drop-in Layer A local memory engine (BM25 offline + optional BGE-M3 Dense RAG + ARVB)
 * for personal daily chat, companion/roleplay assistants, and cost-sensitive local agents:
 *   - Default hard budget: maxTokens = 1,200 (recommended 900-1,800), single-pass 0 controller calls
 *   - Built-in JSONL local storage + bilingual Okapi BM25 ($0) + pluggable Dense vector cache
 *   - Corpus-adaptive safety gate LOCKED ON (never breaks balanced chat or reverse-skew coding logs)
 *   - Exploratory presentation.js OFF by default for maximum server-side prefix-cache hits
 *
 * Boundary Notice:
 *   100% open Layer A code (ZERO proprietary Kept Layer B desktop core).
 *   License: PolyForm Noncommercial 1.0.0 (Non-Commercial Research & Personal Non-Commercial Use Only / 严禁商用).
 *   See ../../LICENSE for full terms (commercial licensing: yxue96753@gmail.com).
 */

const {
  runARVB,
  flattenDenseSessions,
  computeCorpusStats,
  defaultEstimateTokens
} = require('../core/arvb_engine.js');
const {
  LocalMemoryEngine,
  createOpenAIEmbedder
} = require('../core/local_memory_store.js');

const ARVB_LITE_DEFAULTS = Object.freeze({
  edition: 'ARVB-Lite（Layer A 省钱日用版 · 对标 Kept R1 思路）',
  maxTokens: 1200,
  windowChars: 460,
  alpha: 1.15,
  delta: 2.5,
  gamma: 0.03,
  packPolicy: 'break',
  topK: 40,
  topKSessions: 8,
  reverseSkewPolicy: 'safe_bypass',
  header: '=== RETRIEVED MEMORY ==='
});

/**
 * Create a full runnable ARVB-Lite local memory engine (addTurn / addSession / recall).
 * Works offline with BM25 ($0), OR pass `embeddingConfig` (e.g., BAAI/bge-m3 / Ollama) for Dense RAG.
 */
function createLiteMemory(config = {}) {
  const engine = new LocalMemoryEngine(config);
  return {
    engine,
    addTurn: (turn) => engine.addTurn(turn),
    addSession: (sess) => engine.addSession(sess),
    save: (p) => engine.save(p),
    load: (p) => engine.load(p),
    getCorpusStats: () => engine.getCorpusStats(),
    async recall(query, userOpts = {}) {
      const maxTokens = Number.isFinite(Number(userOpts.maxTokens)) ? Number(userOpts.maxTokens) : ARVB_LITE_DEFAULTS.maxTokens;
      const out = await engine.recall(query, {
        retriever: userOpts.retriever || 'auto',
        topK: userOpts.topK || ARVB_LITE_DEFAULTS.topK,
        topKSessions: userOpts.topKSessions || ARVB_LITE_DEFAULTS.topKSessions,
        maxTokens,
        windowChars: userOpts.windowChars || ARVB_LITE_DEFAULTS.windowChars,
        alpha: ARVB_LITE_DEFAULTS.alpha,
        delta: ARVB_LITE_DEFAULTS.delta,
        gamma: ARVB_LITE_DEFAULTS.gamma,
        packPolicy: ARVB_LITE_DEFAULTS.packPolicy,
        forceBypassGate: false, // Locked ON in ARVB-Lite
        reverseSkewPolicy: userOpts.reverseSkewPolicy || ARVB_LITE_DEFAULTS.reverseSkewPolicy,
        header: userOpts.header !== undefined ? userOpts.header : ARVB_LITE_DEFAULTS.header,
        tail: '',
        tokenizer: userOpts.tokenizer || defaultEstimateTokens
      });
      out.meta.edition = ARVB_LITE_DEFAULTS.edition;
      if (maxTokens > 2400) {
        out.meta.warnings.push(
          `ARVB-Lite（省钱日用版）提示：maxTokens=${maxTokens} 超出日常聊天建议范围 (900-1800)，高召回冲榜请换用 editions/arvb-max（ARVB-Max 冲榜高配版）。`
        );
      }
      if (userOpts.forceBypassGate) {
        out.meta.warnings.push(
          'ARVB-Lite（省钱日用版）已忽略 forceBypassGate=true：语料安全门控强制锁开，防止误伤平衡对话或编程日志。'
        );
      }
      return out;
    }
  };
}

/**
 * Standalone plug-in API (if you already have your own BM25 / hybrid retriever).
 */
function conditionLite(turns, query, userOpts = {}) {
  const maxTokens = Number.isFinite(Number(userOpts.maxTokens)) ? Number(userOpts.maxTokens) : ARVB_LITE_DEFAULTS.maxTokens;
  const out = runARVB(turns, query, {
    retrieverType: userOpts.retrieverType || 'bm25',
    maxTokens,
    windowChars: userOpts.windowChars || ARVB_LITE_DEFAULTS.windowChars,
    alpha: ARVB_LITE_DEFAULTS.alpha,
    delta: ARVB_LITE_DEFAULTS.delta,
    gamma: ARVB_LITE_DEFAULTS.gamma,
    packPolicy: ARVB_LITE_DEFAULTS.packPolicy,
    corpusStats: userOpts.corpusStats || null,
    forceBypassGate: false,
    reverseSkewPolicy: userOpts.reverseSkewPolicy || ARVB_LITE_DEFAULTS.reverseSkewPolicy,
    header: userOpts.header !== undefined ? userOpts.header : ARVB_LITE_DEFAULTS.header,
    tail: '',
    tokenizer: userOpts.tokenizer || defaultEstimateTokens
  });
  out.meta.edition = ARVB_LITE_DEFAULTS.edition;
  if (maxTokens > 2400) {
    out.meta.warnings.push(
      `ARVB-Lite（省钱日用版）提示：maxTokens=${maxTokens} 超出日常聊天建议范围 (900-1800)，高召回冲榜请换用 editions/arvb-max。`
    );
  }
  if (userOpts.forceBypassGate) {
    out.meta.warnings.push('ARVB-Lite（省钱日用版）已忽略 forceBypassGate=true：安全门控保持锁开。');
  }
  return out;
}

function conditionDenseLite(sessions, query, userOpts = {}) {
  return conditionLite(flattenDenseSessions(sessions), query, { ...userOpts, retrieverType: 'dense' });
}

module.exports = {
  ARVB_LITE_DEFAULTS,
  createLiteMemory,
  createOpenAIEmbedder,
  conditionLite,
  conditionDenseLite,
  computeCorpusStats
};
