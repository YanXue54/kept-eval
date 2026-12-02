# 个人用户使用指南：Layer A 纯开源本地记忆引擎（`ARVB-Lite` 与 `ARVB-Max`）

> **非商业许可声明（严禁商用）：**
> `editions/` 中的全部 Layer A 源码采用 **PolyForm Noncommercial 1.0.0** 协议（[官方条款](https://polyformproject.org/licenses/noncommercial/1.0.0/)），文档与评测日志采用 **CC BY-NC 4.0** 协议。允许个人学习、非商业日常使用与学术复现；**严禁任何形式的商业集成、收费产品或付费 API/SaaS 部署**（商业授权请联系 `yxue96753@gmail.com`）。

本目录为个人开发者提供**零外部数据库、零第三方 npm 依赖、开箱即跑的完整 Layer A 本地记忆引擎**（平铺 JSONL 落盘 + 双语 Okapi BM25 + 可插拔 `BAAI/bge-m3` / 本地 Ollama 向量会话检索与本地 `.vecs.json` 向量缓存 + ARVB 角色预算控制）。

注意：`editions/` 为纯开源 **Layer A** 引擎，不含闭源商业桌面内核 Layer B（`Kept R1 / R1+`）。

## 两个开箱版本对比

| 对比维度 | `ARVB-Lite`（低预算日用版） | `ARVB-Max`（高配实验版） | 闭源桌面端 Layer B（`Kept R1 / R1+`，不在本仓） |
| --- | --- | --- | --- |
| **开放状态与许可** | 完整开源（PolyForm-NC 1.0.0 严禁商用） | 完整开源（PolyForm-NC 1.0.0 严禁商用） | 闭源商业软件（仅公开逐题日志供可证伪审计） |
| **适用场景** | 个人日常 AI 聊天、伴侣、角色扮演、低预算本地助手 | LongMemEval、跨会话复杂问答、评测复现 | 商业桌面端（`≤900` tok 省钱档 / `89.58%` 深度档） |
| **存储与检索** | 平铺 JSONL + 双语 BM25（`$0` 离线）/ 可选 BGE-M3 向量缓存 | 平铺 JSONL + `BAAI/bge-m3` / Ollama 向量会话 RAG（断网自动回退 BM25） | `2.1–4.2 MB` 本地结构化金字塔库 + `7.7–10.6 ms` 混合检索 |
| **回顾集 LME 实测（`n=400`）** | 离线 BM25 **`81.50%`** / 接向量 **`83.25%`** | 接 `BAAI/bge-m3` **`83.25%`**（探索格式化 `85.50%`；`GLM-4.5-Air` `75.00%`） | `Kept R1` `83.75%` / `Kept R1+` `89.58% ± 0.52%` |
| **防误用护栏** | 语料门控强制开启（平衡对话与 Claude Code `tool_result` 反向日志自动旁路）；关闭探索格式化；超宽预算自动提醒 | 语料门控默认开启；探索性格式化模块需显式开启；误用于低预算日聊自动提醒换 `ARVB-Lite` | 见主 README `r1_v2_release/` 审计包 |
| **目录与文档** | [`editions/arvb-lite/`](../editions/arvb-lite/README.md) | [`editions/arvb-max/`](../editions/arvb-max/README.md) | 见 [`Kept_R1_Technical_Paper.pdf`](../r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf) |

## 快速体验与离线自检（0 API 消耗）

```bash
# 运行全部 12 项离线存储、向量缓存、断网回退与防误用护栏自测
node editions/test_editions.js

# 分别体验两个版本
node editions/arvb-lite/example.js
node editions/arvb-max/example.js
```

返回主学术复现文档：[`README.md`](../README.md)
