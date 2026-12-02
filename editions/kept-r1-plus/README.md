# Kept R1+（冲榜实验版：宽预算多会话高召回，适合 LongMemEval / 复杂多跳评测与实验冲分）

> **许可声明**：本目录为 Kept **Layer A 后检索预算层**的开源预设，遵循根目录 [CC BY-NC 4.0](../../LICENSE)，仅限个人非商业使用与学术研究，**严禁商用**。（说明：Kept 桌面端本地存储/索引核心 Layer B 保持闭源。）

## 定位说明
- **`Kept R1+` = 冲榜实验版（高召回与实验探索优先）**：面向 LongMemEval、PersonaMem、跨会话复杂计数/时间推理评测与算法实验。
  1. **宽硬预算 + `skip-to-fit` 装包**：默认 `maxTokens = 3600`（可设至 `6000`），实测在 Dense `BAAI/bge-m3` 池上达到 **`97.42%` 金标轮存活率 / `96.80%` 全证据完整保留率**；
  2. **论文同款验证参数**：`α = 1.15`、`δ = 2.5`、`γ = 0.03`、`L = 460`（Dense `DeepSeek-Flash` `62.75% → 83.25%`；`GLM-4.5-Air` `58.00% → 75.00%`）；
  3. **显式实验开关**：默认 `experimentalPresentation: false`（仅启用已获统计验证的纯 ARVB）；若要复现论文全层 `85.50% / 75.75%` 或做格式化规则对比，可显式传 `experimentalPresentation: true`；
  4. **自带语料安全门控**：遇到 LoCoMo 平衡对话或 CodeMemo 反向偏斜代码日志自动旁路，避免榜单掉分。

## 什么时候不要用 `Kept R1+`？
- **日常高频个人聊天 / 伴侣 / 角色扮演请勿直接套用 `Kept R1+`**：单轮 Token 消耗是 `Kept R1` 的 `3×` 以上且宽上下文在对抗无解题上拒答略低，日常使用请改用 **[`Kept R1`（省钱日用版）](../kept-r1/README.md)**。

## 5 行代码接入

```js
const { conditionDenseKeptR1Plus, conditionKeptR1Plus } = require('./index.js');

// 1) Dense 会话检索冲榜（如 BGE-M3 Top-10 sessions）
const out = conditionDenseKeptR1Plus(top10Sessions, query, {
  maxTokens: 3600,
  experimentalPresentation: false // 默认 false（纯已验证 ARVB）；可选 true 开启探索性 P1-P5
});
console.log(out.context);

// 2) BM25 轮次检索冲榜
const outBm25 = conditionKeptR1Plus(top50Turns, query, { maxTokens: 3600 });
```

运行离线演示：
```bash
node example.js
```
