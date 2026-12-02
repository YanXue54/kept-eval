# 省钱版（Budget Edition · 日常个人聊天 / 防幻觉稳拒答）

> **许可声明**：本目录代码遵循根目录 [CC BY-NC 4.0](../../LICENSE)，仅限个人非商业使用与学术研究，**严禁商用**。

## 适合谁？（选型防踩坑）
- **个人日常 AI 聊天 / 伴侣 / 角色扮演 / 低预算本地助手**，希望：
  1. **尽量省 API 钱**：默认硬预算 `maxTokens = 1200`（建议 `900–1800`），单轮 0 步控制器调用、0 额外小模型、纯 CPU ~2.5 ms；
  2. **高拒答抗干扰**：论文在 LoCoMo 10 段独立对话聚类实证中表明，紧单轮预算比宽多步检索省 `11×` 输入 Token，且在对抗/无解问题上反超 `+3.78` pt（`8/10` 对话胜出，`p = 0.0078`）；
  3. **最大化服务端前缀缓存命中**：默认关闭探索性 `presentation.js`，保持提示词格式稳定；
  4. **绝不误伤平衡聊天或编程助手日志**：语料自适应安全门控**强制常开**，遇到双人平衡对话（`ρ < 2.0`）或 Claude Code / `tool_result` 反向偏斜日志（`ρ < 0.7`）自动安全旁路。

## 什么时候**不要**用省钱版？
- 如果你在跑 **LongMemEval / 多场复杂跨会话合成评测 / 冲击最高准确率榜单**，请改用 **[冲榜版 (`editions/benchmark/`)](../benchmark/README.md)**。

## 5 行代码接入

```js
const { conditionDenseBudget, conditionBudget } = require('./index.js');

// 1) 会话级向量检索（Dense RAG，如 BGE-M3）
const out = conditionDenseBudget(topKSessions, userQuery, { maxTokens: 1200 });
console.log(out.context); // 直接拼进 LLM Prompt（严格 <= 1200 估算 token）
console.log(out.meta);    // 查看 regime、skewRatio、warnings，防误用

// 2) 轮次级 BM25 / 混合检索
const out2 = conditionBudget(retrievedTurns, userQuery, { maxTokens: 1200 });

// 3) 若接入的是 Claude Code / 编程代理反向偏斜日志，可选开启对称窗口压缩长 tool_result：
const outCode = conditionBudget(codingTurns, userQuery, {
  maxTokens: 1200,
  reverseSkewPolicy: 'sym_qwindow'
});
```

运行离线演示：
```bash
node example.js
```
