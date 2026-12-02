'use strict';
/**
 * ARVB-Max（Layer A 冲榜高配版 · 对标 Kept R1+ 高召回思路：宽预算 ≤3,600 tok、BGE-M3 向量会话检索 + skip-to-fit）
 *
 * Complete drop-in high-spec Layer A memory engine built for maximum multi-session recall & benchmarks:
 *   - Built-in JSONL local storage + Dense Session RAG (BAAI/bge-m3 / Ollama / OpenAI w/ local vector cache)
 *     + resilient automatic offline Okapi BM25 fallback
 *   - Default hard budget: maxTokens = 3,600 (up to 6,000), skip-to-fit packing (97.42% gold-turn ID survival,
 *     96.80% all-gold completeness on LongMemEval_S BGE-M3 top-10 pool)
 *   - Verified Table 7 benchmarks: 83.25% pure ARVB / 85.50% w/ exploratory presentation.js (DeepSeek-Flash);
 *     75.00% pure ARVB (Zhipu GLM-4.5-Air) — zero write-time LLM extraction cost!
 *   - Corpus-adaptive safety gate ON by default; exploratory presentation.js opt-in only
 *
 * Boundary Notice:
 *   100% open Layer A code (ZERO proprietary Kept Layer B desktop core).
 *   License: PolyForm Noncommercial 1.0.0 (Non-Commercial Research & Personal Non-Commercial Use Only / 严禁商用).
 *   See ../../LICENSE for full terms (commercial licensing: yxue96753@gmail.com).
 */

const fs = require('fs');
const path = require('path');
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

const ARVB_MAX_DEFAULTS = Object.freeze({
  edition: 'ARVB-Max（Layer A 冲榜高配版 · 对标 Kept R1+ 高召回思路）',
  maxTokens: 3600,
  windowChars: 460,
  alpha: 1.15,
  delta: 2.5,
  gamma: 0.03,
  packPolicy: 'skip-to-fit',
  topK: 60,
  topKSessions: 10,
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
      l0Turns: (turns || []).map((t, i) => ({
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
 * Create a full runnable ARVB-Max High-Spec local memory engine (addTurn / addSession / recall).
 * Plug in `embeddingConfig` (SiliconFlow BAAI/bge-m3, Ollama bge-m3, OpenAI) or `embedFn` for
 * 83.25%–85.50% Dense Session RAG + ARVB; falls back automatically to offline BM25 (81.50%) if omitted.
 */
function createMaxMemory(config = {}) {
  const engine = new LocalMemoryEngine(config);
  return {
    engine,
    addTurn: (turn) => engine.addTurn(turn),
    addSession: (sess) => engine.addSession(sess),
    save: (p) => engine.save(p),
    load: (p) => engine.load(p),
    getCorpusStats: () => engine.getCorpusStats(),
    async recall(query, userOpts = {}) {
      const maxTokens = Number.isFinite(Number(userOpts.maxTokens)) ? Number(userOpts.maxTokens) : ARVB_MAX_DEFAULTS.maxTokens;
      const useExpPres = Boolean(userOpts.experimentalPresentation);
      const presCap = useExpPres ? Math.floor(maxTokens * 0.22) : 0;
      const tail = useExpPres ? buildOptionalPresentationTail(engine.getAllTurns().slice(-80), query, presCap) : '';

      const out = await engine.recall(query, {
        retriever: userOpts.retriever || 'auto',
        topK: userOpts.topK || ARVB_MAX_DEFAULTS.topK,
        topKSessions: userOpts.topKSessions || ARVB_MAX_DEFAULTS.topKSessions,
        maxTokens,
        windowChars: userOpts.windowChars || ARVB_MAX_DEFAULTS.windowChars,
        alpha: userOpts.alpha ?? ARVB_MAX_DEFAULTS.alpha,
        delta: userOpts.delta ?? ARVB_MAX_DEFAULTS.delta,
        gamma: userOpts.gamma ?? ARVB_MAX_DEFAULTS.gamma,
        packPolicy: userOpts.packPolicy || ARVB_MAX_DEFAULTS.packPolicy,
        forceBypassGate: Boolean(userOpts.forceBypassGate),
        reverseSkewPolicy: userOpts.reverseSkewPolicy || ARVB_MAX_DEFAULTS.reverseSkewPolicy,
        header: userOpts.header !== undefined ? userOpts.header : ARVB_MAX_DEFAULTS.header,
        tail,
        tokenizer: userOpts.tokenizer || defaultEstimateTokens
      });
      out.meta.edition = ARVB_MAX_DEFAULTS.edition;
      out.meta.experimentalPresentation = useExpPres;

      if (!engine.embedFn && userOpts.retriever !== 'bm25') {
        out.meta.warnings.push(
          'ARVB-Max 提示：当前未配置向量嵌入，已自动使用离线 Okapi BM25（81.50%）；传入 BAAI/bge-m3 embeddingConfig 可解锁高配向量档（83.25%–85.50%）。'
        );
      }
      if (useExpPres) {
        out.meta.warnings.push(
          'ARVB-Max 提示：已开启探索性 presentation.js（对照实验边际增益 p = 0.137–0.807 未达显著，仅建议评测对比开启）。'
        );
      }
      if (userOpts.workload === 'daily_chat') {
        out.meta.warnings.push(
          '防误用告警：ARVB-Max（冲榜高配版）单轮 Token 消耗约为 ARVB-Lite 的 3 倍；日常高频个人聊天请改用 editions/arvb-lite（省钱日用版）。'
        );
      }
      return out;
    }
  };
}

/**
 * Standalone plug-in API (if you already have your own Dense / BM25 retriever).
 */
function conditionMax(turns, query, userOpts = {}) {
  const maxTokens = Number.isFinite(Number(userOpts.maxTokens)) ? Number(userOpts.maxTokens) : ARVB_MAX_DEFAULTS.maxTokens;
  const useExpPres = Boolean(userOpts.experimentalPresentation);
  const presCap = useExpPres ? Math.floor(maxTokens * 0.22) : 0;
  const tail = useExpPres ? buildOptionalPresentationTail(turns, query, presCap) : '';

  const out = runARVB(turns, query, {
    retrieverType: userOpts.retrieverType || 'bm25',
    maxTokens,
    windowChars: userOpts.windowChars || ARVB_MAX_DEFAULTS.windowChars,
    alpha: userOpts.alpha ?? ARVB_MAX_DEFAULTS.alpha,
    delta: userOpts.delta ?? ARVB_MAX_DEFAULTS.delta,
    gamma: userOpts.gamma ?? ARVB_MAX_DEFAULTS.gamma,
    packPolicy: userOpts.packPolicy || ARVB_MAX_DEFAULTS.packPolicy,
    corpusStats: userOpts.corpusStats || null,
    forceBypassGate: Boolean(userOpts.forceBypassGate),
    reverseSkewPolicy: userOpts.reverseSkewPolicy || ARVB_MAX_DEFAULTS.reverseSkewPolicy,
    header: userOpts.header !== undefined ? userOpts.header : ARVB_MAX_DEFAULTS.header,
    tail,
    tokenizer: userOpts.tokenizer || defaultEstimateTokens
  });
  out.meta.edition = ARVB_MAX_DEFAULTS.edition;
  out.meta.experimentalPresentation = useExpPres;
  if (useExpPres) {
    out.meta.warnings.push('ARVB-Max 提示：已开启探索性 presentation.js（边际增益 p = 0.137–0.807 未达显著）。');
  }
  if (userOpts.workload === 'daily_chat') {
    out.meta.warnings.push('防误用告警：日常高频个人聊天请改用 editions/arvb-lite（省钱日用版）。');
  }
  return out;
}

function conditionDenseMax(sessions, query, userOpts = {}) {
  return conditionMax(flattenDenseSessions(sessions), query, { ...userOpts, retrieverType: 'dense' });
}

module.exports = {
  ARVB_MAX_DEFAULTS,
  createMaxMemory,
  createOpenAIEmbedder,
  conditionMax,
  conditionDenseMax,
  computeCorpusStats
};
