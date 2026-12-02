# Kept 2.5 & 4.0: Public Benchmark Verification Logs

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
