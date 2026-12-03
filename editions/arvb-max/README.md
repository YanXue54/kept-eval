# ARVB-Max（Layer A 冲榜高配版 · 对标 Kept R1+ 高召回思路：宽预算 ≤3,600 tok、BGE-M3 向量会话检索 + `skip-to-fit`）

> **许可与边界声明**：本目录为 **Layer A 纯开源高配本地记忆引擎**（自带平铺 JSONL 落盘 + 会话级向量 RAG 与本地向量缓存 + 断网自动回退双语 Okapi BM25 + 严格硬预算 ARVB，**0 第三方依赖、0 闭源 Kept 核心代码**），遵循根目录 [MIT License](../../LICENSE)，仅限个人非商业使用与学术研究，**允许自由使用与修改；评测数据与文稿遵循 CC BY-NC 4.0**。
> *(注：桌面端多步控制器与闭源双时态存储引擎 `Kept R1+`（`89.58%`）属于闭源 Layer B；本高配开源版在 0 写入 LLM 费用下即可在 LongMemEval_S 达到 `83.25%–85.50%`，追平旧版 Kept 4.0。)*

## 实测性能（论文 Table 7，LongMemEval_S `n = 400`）
- **高配向量模式（`BAAI/bge-m3` + 纯 ARVB）**：DeepSeek-Flash **`83.25%`**（比裸 BGE-M3 `62.75%` 暴涨 **`+20.50` pt**）；Zhipu `GLM-4.5-Air` **`75.00%`**（比裸 BGE-M3 `58.00%` 暴涨 **`+17.00` pt**）
- **开启探索性格式化（`experimentalPresentation: true`）**：DeepSeek-Flash **`85.50%`** / `GLM-4.5-Air` **`75.75%`**（论文实证边际提升 `p = 0.137–0.807` 未达统计显著，默认关闭按需开启）
- **离线回退模式（无向量 API 时自动切双语 Okapi BM25 + ARVB）**：DeepSeek-Flash **`81.50%`**（`\$0` 离线运行）
- **证据保留率**：`skip-to-fit` 装包实现 **`97.42%` 金标轮存活 / `96.80%` 全证据完整保留**，纯 CPU 打包仅 `p50 = 2.53 ms`。

## 什么时候不要用 `ARVB-Max`？
- **高频日常个人聊天 / 伴侣应用**请优先选用 **[`ARVB-Lite`（Layer A 省钱日用版）](../arvb-lite/README.md)**（单轮 Token 只有 `1/3`，且无解对抗题拒答更稳）。

## 6 行代码接入（支持 SiliconFlow / 本地 Ollama / OpenAI 向量）

```js
const { createMaxMemory } = require('./index.js');

const mem = createMaxMemory({
  storePath: './highspec_memory.jsonl',       // 本地落盘，无需安装任何数据库
  embeddingConfig: {
    baseUrl: 'https://api.siliconflow.cn/v1', // 本地 Ollama 填 http://127.0.0.1:11434/v1
    apiKey: process.env.SILICONFLOW_API_KEY,  // Ollama 本地填 'ollama'
    model: 'BAAI/bge-m3'                      // 会话向量自动本地缓存 (.vecs.json)，不重复计费
  }
});

mem.addSession({ sessionId: 's1', date: '2026-09-01', turns: [ /* { role, text }... */ ] });

const out = await mem.recall('跨会话总结我买过的所有陶瓷杯', {
  maxTokens: 3600,
  experimentalPresentation: false // 默认 false（纯已验证 ARVB）；可选 true 复现 85.50% 探索模式
});
console.log(out.context);
```

运行零 API 离线演示：
```bash
node example.js
```
