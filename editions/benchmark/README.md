# 冲榜版（Benchmark Edition · 多会话高召回 / 评测冲分）

> **许可声明**：本目录代码遵循根目录 [CC BY-NC 4.0](../../LICENSE)，仅限个人非商业使用与学术研究，**严禁商用**。

## 适合谁？（选型防踩坑）
- **多会话深挖问答 / 学术评测冲榜（LongMemEval、PersonaMem、跨会话计数与时间推理）**，目标是在固定检索候选池下把证据存活率与准确率拉满：
  1. **宽硬预算 + `skip-to-fit` 装包策略**：默认 `maxTokens = 3600`（可设至 `6000`），实测在 Dense `BAAI/bge-m3` 池上达到 **`97.42%` 金标轮存活率 / `96.80%` 全证据完整保留率**；
  2. **论文同款验证参数**：`α = 1.15`、`δ = 2.5`、`γ = 0.03`、`L = 460`（Dense `DeepSeek-Flash` `62.75% → 83.25%`；`GLM-4.5-Air` `58.00% → 75.00%`）；
  3. **可选探索性模块开关**：默认 `experimentalPresentation: false`（仅启用已获统计验证的纯 ARVB）；若要复现论文全层 `85.50% / 75.75%`，可显式开启 `experimentalPresentation: true`（代码会明确标注该项边际提升 `p = 0.137–0.807` 属探索性功能）；
  4. **依然自带语料安全门控**：遇到 LoCoMo 平衡双人对话或 CodeMemo 反向偏斜代码日志自动安全旁路，防止榜单反向掉分。

## 什么时候**不要**用冲榜版？
- **不要直接拿冲榜版跑高频日常聊天 / 伴侣应用**：单轮 Token 消耗是省钱版的 `3×` 以上，且宽上下文在无解/对抗题上会略微拉低拒答稳定性。日常使用请选 **[省钱版 (`editions/budget/`)](../budget/README.md)**。

## 5 行代码接入

```js
const { conditionDenseBenchmark, conditionBenchmark } = require('./index.js');

// 1) Dense 会话检索冲榜（如 BGE-M3 Top-10 sessions）
const out = conditionDenseBenchmark(top10Sessions, query, {
  maxTokens: 3600,
  experimentalPresentation: false // 默认 false（纯已验证 ARVB）；可选 true 开启探索性 P1-P5
});
console.log(out.context);

// 2) BM25 轮次检索冲榜
const outBm25 = conditionBenchmark(top50Turns, query, { maxTokens: 3600 });
```

运行离线演示：
```bash
node example.js
```
