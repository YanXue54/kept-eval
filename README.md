# Role-Aware Post-Retrieval Budgeting for Asymmetric Dialogue Logs (`v2.0-sci-submission`)

**Author:** Guangjin Zhang (`yxue96753@gmail.com`) | **Manuscript PDF (v2.0):** [`r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf`](./r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf) | **License:** [CC BY-NC 4.0 (Non-Commercial Only)](./LICENSE)

> **License Notice (Non-Commercial Research & Reproduction Only / 严禁商用):**
> All Layer A source code, ARVB conditioning harnesses, evaluation scripts, figures, and verification logs in this repository are publicly released under **[Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)](./LICENSE)**. Academic research, peer review, teaching, and personal non-commercial use are welcomed with citation; **commercial use, commercial product integration, or paid SaaS/API deployment is strictly prohibited without prior written authorization from the author** (`yxue96753@gmail.com`).

### For Peer Reviewers: Reproducibility & Layer A / Layer B Map

1. **Exact Manuscript Snapshot (`Tag v2.0-sci-submission`):** Inspect [`r1_v2_release/`](./r1_v2_release/) (`198` SHA-256-indexed artifacts in [`MANIFEST_SHA256.json`](./r1_v2_release/MANIFEST_SHA256.json), manuscript PDF in [`r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf`](./r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf)).
2. **100% End-to-End Runnable (Layer A — Tables 4, 7, 11):** [`r1_v2_release/layer_a_scripts/`](./r1_v2_release/layer_a_scripts/) (exact benchmark harnesses) and [`editions/arvb-lite`](./editions/arvb-lite/) / [`editions/arvb-max`](./editions/arvb-max/) (standalone Layer A BM25 + `BAAI/bge-m3` Dense RAG + ARVB SDK) reproduce **Layer A** open-retriever results (`81.50%` BM25+ARVB; `83.25%` Dense+ARVB / `85.50%` w/ exploratory `presentation.js`; `75.00%` on `GLM-4.5-Air`) with zero proprietary imports.
3. **Closed-Core Industrial Audit Only (Layer B — Tables 2–3, 8–10):** As disclosed in the manuscript Declarations, the commercial `Kept` desktop storage/index and multi-step controller core (`Kept R1` `83.75%`, `Kept R1+` `89.58% ± 0.52%`) is **not** included in this repository (`editions/arvb-max` is Layer A only, not closed-core `Kept R1+`). Reviewers can independently verify and re-grade every Layer B output via the per-item prediction/judgment JSONLs and `UsageLedger` files archived in [`r1_v2_release/runs/`](./r1_v2_release/runs/), [`r1_v2_release/d_test_runs/`](./r1_v2_release/d_test_runs/), and [`r1_v2_release/audit_metrics/`](./r1_v2_release/audit_metrics/).

---

## 个人用户开箱即用：Layer A 高配纯开源本地记忆引擎（`ARVB-Lite` 省钱日用版 vs `ARVB-Max` 冲榜高配版）

本仓库为个人开发者提供**零外部数据库、零第三方 npm 依赖、开箱即跑的完整 Layer A 本地记忆引擎**（自带平铺 JSONL 落盘 + 双语 Okapi BM25 + 可插拔 `BAAI/bge-m3` / 本地 Ollama 向量会话检索与本地向量缓存 + 严格硬预算 ARVB，**CC BY-NC 4.0 严禁商用**）。为避免个人用户选错配置，直接拆成两个语义明确、自带防误用护栏的版本：

- **`ARVB-Lite`（Layer A 省钱日用版 · 对标 `Kept R1` 省钱思路：低预算 ≤1,200 tok、单轮防幻觉、零写入开销，适合个人日常聊天 / 伴侣 / 角色扮演）** → [`editions/arvb-lite/`](./editions/arvb-lite/README.md)
- **`ARVB-Max`（Layer A 冲榜高配版 · 对标 `Kept R1+` 高召回思路：宽预算 ≤3,600 tok、`BAAI/bge-m3` 向量会话检索 + `skip-to-fit`，实测 LongMemEval `83.25%–85.50%`，适合跨会话复杂问答与评测冲分）** → [`editions/arvb-max/`](./editions/arvb-max/README.md)

| 对比维度 | `ARVB-Lite`（Layer A 省钱日用版 · 对标 `Kept R1` 思路） | `ARVB-Max`（Layer A 冲榜高配版 · 对标 `Kept R1+` 思路） | 闭源商业内核 Layer B（`Kept R1 / R1+` 桌面端） |
| --- | --- | --- | --- |
| **开放状态与许可** | **完整开源（CC BY-NC 4.0 严禁商用）** | **完整开源（CC BY-NC 4.0 严禁商用）** | **闭源商业软件**（本仓库仅公开逐题日志供可证伪审计） |
| **适用场景** | 个人日常 AI 聊天 / 伴侣 / 角色扮演 / 低预算本地助手 | LongMemEval / 多会话复杂问答 / 学术评测冲分 | 商业桌面端极致性价比（`≤900` tok 省钱档 / `89.58%` 深度档） |
| **存储与检索** | 平铺 JSONL + 双语 BM25（`$0` 离线）/ 可选 BGE-M3 向量缓存 | 平铺 JSONL + `BAAI/bge-m3` / Ollama 向量会话 RAG（断网自动回退 BM25） | `2.1–4.2 MB` 本地双时态结构化金字塔库 + `7.7–10.6 ms` 混合检索 |
| **实测准确率（LME `n=400`）** | 离线 BM25 **`81.50%`** / 接向量 **`83.25%`** | 接 `BAAI/bge-m3` **`83.25%`**（探索格式化 **`85.50%`**；`GLM-4.5-Air` `75.00%`） | `Kept R1`（≤900 tok）**`83.75%`** / `Kept R1+` **`89.58% ± 0.52%`** |
| **防用错护栏** | 语料门控**强制锁开**（平衡对话与 Claude Code `tool_result` 反向日志自动旁路）；关闭探索格式化；超宽预算自动告警 | 语料门控默认开启；探索性 `presentation.js` 需显式开启；误用于日常聊天自动提醒换 `ARVB-Lite` | 见下方 `r1_v2_release/` 论文审计包 |
| **快速体验（0 API）** | `node editions/arvb-lite/example.js` | `node editions/arvb-max/example.js` | 见 `r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf` |

一键跑通两套版本全部 12 项离线存储、向量缓存、断网回退与防误用测试（0 API 消耗）：
```bash
node editions/test_editions.js
```

---

## Latest Academic Release: Layer A Replication Package & Industrial Audit (`r1_v2_release/`, Tag `v2.0-sci-submission`)

This release packages **198 SHA-256-indexed artifacts** ([`MANIFEST_SHA256.json`](./r1_v2_release/MANIFEST_SHA256.json), zero proprietary core files, zero API secrets) separating generalizable post-retrieval conditioning (**Layer A**, source-available under CC BY-NC 4.0) from the closed-core serverless desktop engine (**Layer B**, `Kept` frozen binary `SHA-256 = 83b8d9beafdd5daed64c7ddf650c2385c81ef8f28cffb97c2969886266331eed`, git commit `163c5b7`, audited as a falsifiable industrial case).

### Key Verified Results (Retrospective Disjoint Splits + Prospective Unseen External Benchmarks)

| Experiment / Benchmark | Key Verified Finding | Artifact Path |
| --- | --- | --- |
| **Dense `BAAI/bge-m3` · `DeepSeek-Flash`** (`LME D_test`, `n = 400`) | `Raw 62.75%` → `Sym. Q-Win (3-run) 76.17% ± 1.13%` → **`F3 Role Boost Only 83.25%` (`+7.00` pt, exact `p = 0.000041`)** → **`Full ARVB 83.25%`** (`94/12`, `p < 1e-14`); `p50 = 2.53 ms` CPU, `0.50%` real-BPE overflow | [`r1_v2_release/open_benchmarks/tier2_causal_split_and_repeats/`](./r1_v2_release/open_benchmarks/tier2_causal_split_and_repeats/) |
| **Dense `BAAI/bge-m3` · `GLM-4.5-Air`** (`LME D_test`, `n = 400`, 2nd reasoning family) | `Raw 58.00%` → `Uniform Clip 63.50%` → **Standalone `+ARVB` `75.00%` (`+17.00` pt, `87/19`, `p < 1e-10`)** → `+pres. 75.75%` (`+0.75` pt, `p = 0.807` n.s.) | [`r1_v2_release/open_benchmarks/open_dense_bge_m3_glm45_test_lme/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_glm45_test_lme/) |
| **Okapi BM25 · `DeepSeek-Flash`** (`LME D_test`, `n = 400`) | `Raw 77.00%` → **Standalone `+ARVB` `81.50%` (`+4.50` pt, `25/7`, `p = 0.0027`)** | [`r1_v2_release/open_benchmarks/open_bm25_deepseek_test_lme/`](./r1_v2_release/open_benchmarks/open_bm25_deepseek_test_lme/) |
| **Prospective Unseen `PersonaMem-v2`** (`200` personas, exact 4-way MCQ, 0 LLM judge) | Locked ARVB lifts gold-snippet survival **`+17.0` pt** (`31.0% → 48.0%`); BM25 lexical recall ceiling bounds end-to-end MCQ (`42.50% → 44.50%`, `p = 0.608`, n.s.) | [`r1_v2_release/open_benchmarks/prospective_personamem_v2_200/`](./r1_v2_release/open_benchmarks/prospective_personamem_v2_200/) |
| **Prospective Unseen `CodeMemo` SE Logs** (`66` Claude Code sessions, `153` SE Qs) | Forward SE project (`3.05x`): forced ARVB **`+8.00` pt** (`84% → 92%`); reverse-skew repos (`0.34x–0.45x` `tool_result` in user): forced ARVB degrades `-1.89` / `-4.00` pt while locked gate gives **`153/153` safe bypass** | [`r1_v2_release/open_benchmarks/prospective_codememo_se_153/`](./r1_v2_release/open_benchmarks/prospective_codememo_se_153/) |
| **Industrial Case (`Kept R1` vs `Kept R1+`, `v2.0`)** (`LME 400` + `LoCoMo 1,886`, `k = 10` convs) | Same-SHA ablations (`P1–P5` exact `p ≥ 0.250`, input tokens `±1.5%`); on LoCoMo adversarial abstention, tight **`Kept R1` (`≤ 900` tok, `11×` fewer tokens) beats `Kept R1+` (`91.73%` vs `87.94%`, `8/10` convs, exact perm `p = 0.0078`)** | [`r1_v2_release/audit_metrics/p0_p1_forensic_audit_v5.json`](./r1_v2_release/audit_metrics/p0_p1_forensic_audit_v5.json) |

### Quick Offline Verification (Zero API Keys Required)

```bash
cd r1_v2_release
node toy_verify_presentation.js
node layer_a_scripts/eval_open_retriever_plugin.js --self-test
```

---

## Historical Archive: Legacy Kept 2.5 & 4.0 Public Verification Logs

*All original legacy Kept 2.5 / 4.0 files (`Kept_4.0_Technical_Paper.pdf`, `predictions/`, `results/`, `figures/`, and `preregistration_r1_v1/`) remain preserved below untouched for historical auditability.*

### Kept 2.5 & 4.0: Public Benchmark Verification Logs

**Author:** Guangjin Zhang (`yxue96753@gmail.com`) | **Technical Paper:** [Kept_4.0_Technical_Paper.pdf](./Kept_4.0_Technical_Paper.pdf)

**Kept** is a closed-source, local-first pyramid memory engine written in **258.2 KB** of plain JavaScript (5,763 lines including inline documentation and stop-word tables) with no third-party npm runtime packages and no external database processes (no Neo4j, Postgres, Qdrant, Docker, or GPU cluster).

This repository releases the complete raw prediction logs (**4,972 outputs total**) and summary scoreboards for **two operating points** on the same local storage pyramid across the full official splits of **LongMemEval_S** (`n = 500`) and **LoCoMo** (`n = 1,986`):
- **Kept 2.5 (Commercial Tier):** mean **880.5 context tokens**, **0 agent steps**, **10 ms** pure-local assembly (`169 ms` with free reranking; `687.5 ms` on cold-loaded LongMemEval_S stores), **$0.61 (RMB 4.42)** total answering cost across all 2,486 questions (`$0.00025`/query).
- **Kept 4.0 (Deep Recall Tier):** mean **5.1k to 5.5k context tokens**, **2.7 tool steps**, **$2.00 (RMB 14.47)** total answering cost across all 2,486 questions (`<$0.0008`/query).

---

## Official Full-Split Results (2,486 Questions × 2 Operating Points)

![Pareto Frontier: Accuracy vs Infrastructure Footprint](./figures/fig2_pareto_frontier.svg)

![Controlled 200-QA Evolution Curves](./figures/fig3_ablation_curves.svg)

![Full-Split Per-Category Performance](./figures/fig4_category_breakdown.svg)

- **Reader Backbone:** `DeepSeek-Flash` (`reasoning_effort=max`)
- **Consolidation & Optional Tool Controller:** `DeepSeek-Flash` (`reasoning_effort=none`; 0 calls at runtime for Kept 2.5)
- **Embeddings / Reranker:** `Qwen/Qwen3-Embedding-8B` + `BAAI/bge-reranker-v2-m3`
- **Cross-Family Judge:** `Qwen/Qwen2.5-72B-Instruct` under official per-question-type LongMemEval rubrics

### 1. LongMemEval_S `500 / 500` — **Kept 2.5: 76.20%** `381/500` | **Kept 4.0: 85.60%** (`428/500`)

| Category | n | Kept 2.5 (`880 tok, 0-step`) | Kept 4.0 (`5.1k tok, 2.7 steps`) |
| --- | ---: | ---: | ---: |
| `single-session-user` | 70 | 97.14% (68/70) | **98.57%** (69/70) |
| `single-session-assistant` | 56 | 57.14% (32/56) | **94.64%** (53/56) |
| `knowledge-update` | 78 | 85.90% (67/78) | **92.31%** (72/78) |
| `temporal-reasoning` | 133 | 77.44% (103/133) | **80.45%** (107/133) |
| `single-session-preference` | 30 | 63.33% (19/30) | **80.00%** (24/30) |
| `multi-session` | 133 | 69.17% (92/133) | **77.44%** (103/133) |
| **Overall (500/500)** | **500** | **76.20%** (381/500) | **85.60%** (428/500) |
| *Answerable / Abstention (`_abs`)* | *470 / 30* | *74.89% / **96.67%*** | ***85.32%** / 90.00%* |

### 2. LoCoMo (`1,986 / 1,986`, All 10 Conversations) — **Kept 2.5: 78.60%** | **Kept 4.0: 83.28%**

| Category | n | Kept 2.5 (`880 tok, 0-step`) | Kept 4.0 (`5.5k tok, 2.7 steps`) | Kept 4.0 Token F1 |
| --- | ---: | ---: | ---: | ---: |
| `4_single-hop` | 841 | 84.07% (707/841) | **90.13%** (758/841) | 30.15% |
| `5_adversarial` | 446 | **90.36%** (403/446) | 86.55% (386/446) | 86.55% |
| `2_temporal` | 321 | 76.32% (245/321) | **78.82%** (253/321) | 21.39% |
| `1_multi-hop` | 282 | 56.03% (158/282) | **70.21%** (198/282) | 25.72% |
| `3_open-domain` | 96 | 50.00% (48/96) | **61.46%** (59/96) | 13.66% |
| **All-5 Overall** | **1,986** | **78.60%** (1,561/1,986) | **83.28%** (1,654/1,986) | -- |
| **Categories 1 to 4 Only** | **1,540** | **75.19%** (F1 25.03%) | **82.34%** (1,268/1,540) | **26.49%** |

*Note:* For LoCoMo `5_adversarial`, official scoring defines F1 as binary abstention accuracy (`1.0` on refusal, `0.0` otherwise), so F1 equals rejection accuracy (`86.55%`).

### 3. Verifiable Case Studies Cited in the Paper

Every worked example and residual failure case discussed in the paper can be inspected directly in `predictions/`:
- **Worked example (`Section 3.4`):** `830ce83f` (`LongMemEval_S`, `knowledge-update`) in `official_predictions_longmemeval_s_500.jsonl` and `official_predictions_kept25_longmemeval_s_500.jsonl`.
- **Multi-session implicit count miss (`Section 6.1`):** `3a704032` (`LongMemEval_S`, `multi-session`) in `official_predictions_longmemeval_s_500.jsonl`.
- **Over-grounding abstention on counterfactual inference (`Section 6.1`):** `conv-26::q14` (`LoCoMo`, `3_open-domain`) in `official_predictions_locomo_1986.jsonl` vs. `official_predictions_kept25_locomo_1986.jsonl`.

---

## Repository Contents (Zero Proprietary Code)

```text
kept-eval/
├── Kept_4.0_Technical_Paper.pdf                           # 11-page technical paper (5 tables, 5 vector figures)
├── README.md
├── VERIFY.md
├── figures/                                               # standalone vector SVG charts
│   ├── fig1_architecture.svg
│   ├── fig2_pareto_frontier.svg
│   ├── fig3_ablation_curves.svg
│   ├── fig4_category_breakdown.svg
│   └── fig5_utc_diagnostics.svg
├── predictions/
│   ├── official_predictions_longmemeval_s_500.jsonl       # Kept 4.0 (500 LME_S, evaluate_qa.py schema)
│   ├── official_predictions_locomo_1986.jsonl             # Kept 4.0 (1,986 LoCoMo, Cat 1-5)
│   ├── official_predictions_kept25_longmemeval_s_500.jsonl # Kept 2.5 (500 LME_S, 880 tok, 0-step)
│   └── official_predictions_kept25_locomo_1986.jsonl      # Kept 2.5 (1,986 LoCoMo, 880 tok, 0-step)
└── results/
    ├── kept40_full_2486_scoreboard.json                   # Kept 4.0 full machine-readable scoreboard
    └── kept25_full_2486_scoreboard.json                   # Kept 2.5 full machine-readable scoreboard
```

See [VERIFY.md](./VERIFY.md) for commands to re-score both LongMemEval_S files directly with the official `xiaowu0162/LongMemEval` `GPT-4o` harness.

---

## Kept R1 / R1+ Pre-Registration & Auditable Closed-Source Protocol (v1.0 — Frozen Before Post-Fix Evaluation)

> **Timestamped Pre-Registration Notice (`2026-12-02`, zero post-fix paid LLM runs executed prior to this commit):**
> Kept is a closed-source commercial engine; its proprietary ingestion/consolidation kernel is **not** released here. Instead, [`preregistration_r1_v1/`](./preregistration_r1_v1/) locks a complete **auditable & falsifiable** pre-registration package before running any post-fix `Kept R1` / `Kept R1+` evaluations (and before the next AML competition season):
> - **Frozen Protocol & Cryptographic Manifest:** [`PREREGISTRATION_PROTOCOL_V1.md`](./preregistration_r1_v1/PREREGISTRATION_PROTOCOL_V1.md) & [`preregistration_manifest_v1.json`](./preregistration_r1_v1/preregistration_manifest_v1.json) (`engine_bundle_sha256 = 452944a7feb894728f5d6a0e9497319a8705d8c6975f9e968db0ee9151b810ba`).
> - **Locked Disjoint Splits & Design-Contact Contamination Audit:** [`disjoint_split_seed20261202.json`](./preregistration_r1_v1/disjoint_split_seed20261202.json) (`D_dev = 200`, `D_test = 2,286`, zero overlap), [`design_contact_log.csv`](./preregistration_r1_v1/design_contact_log.csv) (406 rows), and [`d_test_clean_ids.json`](./preregistration_r1_v1/d_test_clean_ids.json) (`D_test^clean_named = 2,275`, `D_test^clean_strict = 1,909`).
> - **Open, Zero-Dependency Mechanism & Artifact Verifiers (Zero Proprietary Engine Code):**
>   - [`presentation.js`](./preregistration_r1_v1/presentation.js) — standalone deterministic `E → E'` evidence presentation layer (P1–P5).
>   - [`toy_verify_presentation.js`](./preregistration_r1_v1/toy_verify_presentation.js) — run `node preregistration_r1_v1/toy_verify_presentation.js` to verify P1–P5 standalone, `--input <external.jsonl>` on external data, or `--audit-run <run_dir>` to audit released `audit_log.jsonl` artifacts.
>   - [`dual_judge_kappa.js`](./preregistration_r1_v1/dual_judge_kappa.js) — run `node preregistration_r1_v1/dual_judge_kappa.js --judge-a <qwen.jsonl> --judge-b <gpt4o.jsonl>` to compute exact Cohen's κ and McNemar's test.
> - **Historical Preservation Guarantee:** All **4,972** prior Kept 2.5 / Kept 4.0 prediction outputs in `predictions/` remain untouched and permanently archived.
