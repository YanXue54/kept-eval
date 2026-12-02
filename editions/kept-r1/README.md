# Kept R1（省钱日用版：低成本单轮防幻觉，适合个人日常聊天 / 伴侣 / 角色扮演）

> **许可声明**：本目录为 Kept **Layer A 后检索预算层**的开源预设，遵循根目录 [CC BY-NC 4.0](../../LICENSE)，仅限个人非商业使用与学术研究，**严禁商用**。（说明：Kept 桌面端本地存储/索引核心 Layer B 保持闭源。）

## 定位说明
- **`Kept R1` = 省钱日用版（日常聊天与低账单优先）**：面向个人日常 AI 对话、伴侣、角色扮演或低成本本地助手。
  1. **极致省钱**：默认硬预算 `maxTokens = 1200`（建议 `900–1800`），单轮 0 步控制器调用、0 额外小模型、纯 CPU ~2.5 ms；
  2. **高拒答防幻觉**：论文在 LoCoMo 10 段独立对话聚类实证中表明，紧预算单轮档（`Kept R1`）比宽多步档（`Kept R1+`）省 `11×` 输入 Token，且在对抗/无解问题上反超 `+3.78` pt（`8/10` 对话胜出，`p = 0.0078`）；
  3. **前缀缓存友好**：强制关闭探索性 `presentation.js`，保持提示词前缀稳定以最大化服务端缓存命中；
  4. **防误用安全门控常开**：遇到双人平衡对话（`ρ < 2.0`）或 Claude Code `tool_result` 反向偏斜日志（`ρ < 0.7`）自动安全旁路，不会反向掉分。

## 什么时候改用 `Kept R1+`（冲榜实验版）？
- 如果你在跑 **LongMemEval / 跨会话复杂多跳推理 / 评测冲分或实验探索**，请切换至 **[`Kept R1+`（冲榜实验版）](../kept-r1-plus/README.md)**。

## 5 行代码接入

```js
const { conditionDenseKeptR1, conditionKeptR1 } = require('./index.js');

// 1) Dense 会话检索（如 BGE-M3）
const out = conditionDenseKeptR1(topKSessions, userQuery, { maxTokens: 1200 });
console.log(out.context); // 直接拼进 LLM Prompt（严格 <= 1200 估算 token）
console.log(out.meta);    // 查看 regime、skewRatio、warnings，防误用

// 2) BM25 / 混合轮次检索
const out2 = conditionKeptR1(retrievedTurns, userQuery, { maxTokens: 1200 });

// 3) 编程助手反向偏斜日志（Claude Code tool_result）可选对称窗模式：
const outCode = conditionKeptR1(codingTurns, userQuery, {
  maxTokens: 1200,
  reverseSkewPolicy: 'sym_qwindow'
});
```

运行离线演示：
```bash
node example.js
```
