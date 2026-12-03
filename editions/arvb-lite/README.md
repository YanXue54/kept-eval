# ARVB-Lite（Layer A 省钱日用版 · 对标 Kept R1 思路：低预算 ≤1,200 tok、单轮防幻觉、零写入开销）

> **许可与边界声明**：本目录为 **Layer A 纯开源本地记忆包**（自带平铺 JSONL 落盘 + 双语 Okapi BM25 + 可插拔 BGE-M3 向量检索 + ARVB 算法，**0 第三方依赖、0 闭源 Kept 核心代码**），遵循根目录 [MIT License](../../LICENSE)，仅限个人非商业使用与学术研究，**允许自由使用与修改；评测数据与文稿遵循 CC BY-NC 4.0**。
> *(注：商业级 2.1 MB / ≤900 tok 双时态结构化桌面引擎 `Kept R1` 属于闭源 Layer B，本预设在 Layer A 上复刻其低预算防幻觉路线。)*

## 实测参考性能（论文 Table 7）
- **零成本纯离线模式（内置双语 Okapi BM25 + ARVB，无需任何 Embedding API）**：LongMemEval_S **`81.50%`**（纯本地 CPU ~2.5–5 ms，`\$0` 写入成本）
- **接入向量高配模式（传入 `BAAI/bge-m3` 或本地 Ollama `bge-m3`）**：LongMemEval_S **`83.25%`**（+20.50 pt vs 裸向量 RAG，本地自动缓存向量不重复计费）

## 适合谁？（选型防踩坑）
- **个人日常 AI 聊天 / 伴侣 / 角色扮演 / 低成本本地助手**：
  1. 默认硬预算 `maxTokens = 1200`（建议 `900–1800`），单轮 0 步控制器调用，最大化前缀缓存命中、大幅压低 API 账单；
  2. **安全门控强制锁开**：遇到双人平衡聊天（`ρ < 2.0`）或 Claude Code `tool_result` 反向偏斜日志（`ρ < 0.7`）自动安全旁路；
  3. 强制关闭探索性 `presentation.js`，避免不必要的提示词膨胀。
- 如需跑 **LongMemEval / 跨会话复杂多跳评测冲分**，请改用 **[`ARVB-Max`（Layer A 冲榜高配版）](../arvb-max/README.md)**。

## 6 行代码直接跑通（存 + 查 + 打包全套）

```js
const { createLiteMemory } = require('./index.js');

// 方式 A：纯离线 0 成本（内置双语 BM25 + 本地 JSONL 落盘）
const mem = createLiteMemory({ storePath: './my_chat_memory.jsonl' });

// 方式 B：高配向量模式（支持 SiliconFlow BAAI/bge-m3、本地 Ollama bge-m3 或 OpenAI）
// const mem = createLiteMemory({
//   storePath: './my_chat_memory.jsonl',
//   embeddingConfig: { baseUrl: 'https://api.siliconflow.cn/v1', apiKey: process.env.SF_KEY, model: 'BAAI/bge-m3' }
// });

mem.addTurn({ sessionId: 'day1', date: '2026-10-02', role: 'user', text: '牙医改到下周二上午 10 点了' });
mem.addTurn({ sessionId: 'day1', date: '2026-10-02', role: 'assistant', text: '好的，长篇回复……' });

const out = await mem.recall('牙医改到什么时候了？', { maxTokens: 1200 });
console.log(out.context); // 直接放进系统提示词（严格 <= 1200 估算 token）
console.log(out.meta);    // 查看 retrieverUsed / mode / skewRatio / warnings
```

运行离线演示：
```bash
node example.js
```
