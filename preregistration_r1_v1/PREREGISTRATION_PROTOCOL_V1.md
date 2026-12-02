# Kept R1 / Kept R1+ Post-Fix Evaluation Pre-Registration Protocol (v1.0 — Auditable Closed-Source Edition)

> **PRE-REGISTRATION FREEZE TIMESTAMP**: `2026-12-02T00:47:07.302Z`
> **PRE-REGISTRATION STATUS**: **LOCKED BEFORE ANY POST-FIX PAID LLM EVALUATION** (`D_dev = 0 post-fix runs`, `D_test = 0 post-fix runs`, paid post-fix API spend = `¥0.00`).
> **SCIENTIFIC POSITIONING (§11)**: **Auditable & Falsifiable Longitudinal Case Study on a Closed-Source Commercial Memory Engine** (explicitly NOT claiming third-party ingestion reproducibility; publishing cryptographic hashes, full output-level audit artifacts, dual-judge verification, standalone `presentation.js` + toy verifier, black-box private probe protocol, and pre-registered next-season AML frozen submission).
> **PUBLICATION SAFETY**: This document contains **ZERO proprietary ingestion/consolidation/kernel source code**—only public evaluation prompts, hashes, schemas, and protocol rules—and is safe for direct public timestamping (GitHub / gist / arXiv / OpenTimestamps).
> **ENGINE CODE SNAPSHOT SHA-256** (16 core engine & harness modules): `452944a7feb894728f5d6a0e9497319a8705d8c6975f9e968db0ee9151b810ba`
> **NOTE ON VERSION CONTROL**: Workspace `c:/Users/yx/projects/yanghua` has no `.git` directory; every frozen source file is locked via full SHA-256 digest in `preregistration_manifest_v1.json` and stamped automatically into every `run_summary.json`.
> **PRE-FIX HISTORICAL DISCLAIMER**: All accuracy, mechanism, and cost numbers appearing in pre-fix whitepapers (`Kept_R1_R1Plus_集大成架构升级报告.pdf`, `Kept_R1_R1Plus_全引擎地毯式自检与修补报告.pdf`) are strictly `pre-fix historical` baselines/hypotheses and **MUST NOT** be reported as post-fix v2 system results.

---

## 1. Disjoint Split Specification, Seed & Design-Contact Clean Subsets

- **Split File**: `eval/splits/disjoint_split_seed20261202.json`
  - File SHA-256: `99c79f63d1939e53804f495683da6bfa29d2a3b2c36f7f5c309f8691a0474011`
- **Split Generator Script**: `eval/scripts/build_disjoint_split.js`
  - File SHA-256: `04702c4ea4ccdc89f381e03c80c35b9da049f394ed5afaa9299caa75768aff65`
- **PRNG & Seed**: `mulberry32`, `seed = 20261202`, stratified proportionally by `question_type` (+ `_abs` suffix on LME) and LoCoMo category `1..5`.
- **Hard Disjointness**: `|D_dev| = 200` (`100` LME + `100` LoCoMo), `|D_test| = 2,286` (`400` LME + `1,886` LoCoMo), `|D_dev ∩ D_test| = 0`.
- **Design-Contact Contamination Audit (P0-1)**:
  - Audit Log: `eval/preregistration/design_contact_log.csv` (`406` rows: all `14` explicitly named IDs across code/tests/paper/whitepapers + all `404` historical Kept 4.0 aggregate error-autopsy IDs), SHA-256: `1a8c34cb2cdecf2db1d1a0b833cd9c72018c3394f376a5da920b83606dd3be59`.
  - Clean Subset Manifest: `eval/preregistration/d_test_clean_ids.json`, SHA-256: `ec5d121bf7d9be22abeba7144fabcfaeae31430ef3c4669655cb7958e1638b51`.

| Evaluation Set | Total N | LME N | LoCoMo N | Sorted-ID-Set SHA-256 | Role in Main Paper Table |
| --- | ---: | ---: | ---: | --- | --- |
| `D_dev` | 200 | 100 | 100 | (in `disjoint_split_seed20261202.json`) | Smoke calibration & write-path A/B only (max 3 iterations) |
| `D_test` | 2,286 | 400 | 1,886 | (in `disjoint_split_seed20261202.json`) | Primary held-out split (disjoint from `D_dev`) |
| `D_test^clean_named` | 2275 | 391 | 1884 | `200c0cef92d80846da32bb380c02bcdb5a33311a2e886c8c0650e7b7f5b53924` | **Primary unbiased clean held-out column** (excludes all 11 named `D_test` IDs; `>= 1,500` satisfied) |
| `D_test^clean_strict` | 1909 | 342 | 1567 | `e1e95f77c76780c7ce5206c3d2543a367561062588c37a682771628056d25b94` | **Ultra-strict zero-autopsy column** (excludes named IDs ∪ all 375 old Kept 4.0 errors in `D_test`; `>= 1,500` satisfied; measures zero-regression generalization on unseen previously-correct items) |

### Historical Baseline Reconciliation (Resolving Earlier Slice Differences)

| Historical System | Full Official (500 LME / 1,986 LoCoMo All / 1,540 Cat 1–4) | Old v8 Stratified-200 Slice (Deprecated) | Locked `D_dev (200)` (`seed=20261202`) |
| --- | --- | --- | --- |
| Kept 2.5 (`results_v10_kept25`) | 76.20% (381/500) / 78.60% (1,561/1,986) / 75.19% (1,158/1,540) | 67.00% / 81.00% | **78.00% (78/100) / 78.00% (78/100)** |
| Kept 4.0 (`results_v9_full`) | 85.60% (428/500) / 83.28% (1,654/1,986) / 82.34% (1,268/1,540) | 83.00% / 84.00% | **85.00% (85/100) / 86.00% (86/100)** |

---

## 2. Dataset Provenance, Versions & Cryptographic Hashes

| Dataset | Exact Version / Split | Upstream Repo / HF Revision | Downloaded At (UTC) | Size (Bytes) | File SHA-256 |
| --- | --- | --- | --- | ---: | --- |
| LongMemEval_S | `longmemeval_s_cleaned.json` (500 Q: 470 answerable, 30 `_abs` abstention) | `xiaowu0162/LongMemEval` commit `9e0b455f4ef0e2ab8f2e582289761153549043fc`; HF rev `98d7416c24c778c2fee6e6f3006e7a073259d48f` | `2026-11-29T17:50:09.451Z` | 277383467 | `d6f21ea9d60a0d56f34a05b609c79c88a451d2ae03597821ea3d5a9678c3a442` |
| LoCoMo | `locomo10.json` (10 convs, 1,986 QA: 1,540 Cat 1–4 answerable, 446 Cat 5 adversarial) | `snap-research/locomo` commit `3eb6f2c585f5e1699204e3c3bdf7adc5c28cb376` | `2026-11-29T17:50:11.384Z` | 2805274 | `79fa87e90f04081343b8c8debecb80a9a6842b76a7aa537dc9fdf651ea698ff4` |

---

## 3. Exact Models, Decoding Parameters & Verbatim Prompts

| Pipeline Role | Endpoint | Model ID | `reasoning_effort` | `temperature` / `max_tokens` | Source File |
| --- | --- | --- | --- | --- | --- |
| Single-Session Consolidator (M1) | `https://api.deepseek.com` | `deepseek-flash` | `none` (default) | API default / `max_tokens=1400` | `app/lib/quad_memory.js` |
| Sleep Wiki-Lint (optional) | `https://api.deepseek.com` | `deepseek-flash` | `none` | API default / `max_tokens=1800` | `app/lib/quad_memory.js` |
| Dense Embeddings | `https://api.siliconflow.cn/v1` | `Qwen/Qwen3-Embedding-8B` | N/A | N/A (deterministic) | `app/lib/vector.js` |
| Cross-Encoder Reranker | `https://api.siliconflow.cn/v1` | `BAAI/bge-reranker-v2-m3` | N/A | N/A (deterministic, full `topN`) | `app/lib/vector.js` |
| MemR³ Agent Controller (Kept R1+ only) | `https://api.deepseek.com` | `deepseek-flash` | `none` | API default / `max_tokens=300`, `maxSteps=3` | `app/lib/ultra.js` |
| Optional ViewCard Pruner (M5) | `https://api.deepseek.com` | `deepseek-flash` | `none` | API default / `max_tokens=1100` | `app/lib/ultra.js` |
| Blind Answering Reader | `https://api.deepseek.com` | `deepseek-flash` | `max` (fallback `high` only on empty content, both usages summed) | API default (reasoning model) / `max_tokens=4096` | `eval/scripts/run_kept_r1_eval.js` |
| Bicameral Arbiter (Kept R1+ only, ~20% disagreements) | `https://api.deepseek.com` | `deepseek-flash` | `medium` | API default / `max_tokens=600` | `app/lib/ultra.js` |
| Independent Cross-Family Judge (Primary) | `https://api.siliconflow.cn/v1` | `Qwen/Qwen2.5-72B-Instruct` | N/A | `temperature=0`, `max_tokens=8` | `eval/scripts/run_kept_r1_eval.js` |
| Phase 4 External Verification Judge | Official LongMemEval `evaluate_qa.py` | `gpt-4o` | N/A | Official script defaults | Phase 4 external harness (reports Cohen's κ & disagreement count vs Qwen2.5-72B) |

### Verbatim Reader Prompt (`eval/scripts/run_kept_r1_eval.js`)

```javascript
function buildReaderMessages(question, contextText, questionDate) {
  const sys = [
    'You are answering a question about a user\'s past conversations using ONLY the Memory Context provided below.',
    '1) Temporal & symbolic math: If [CPU_VERIFIED_CALENDAR_MATH] is present, verify which exact milestone dates match the question and use its precomputed exact day intervals directly rather than doing mental calendar subtraction.',
    '2) Counting & ordering: If [STRUCTURED EVIDENCE LEDGER] is present, verify each row against query constraints and deduplicate before counting or ordering.',
    '3) Latest ground truth & state evolution: Follow [EVOLUTION] chains and [CURRENT] vs [OUTDATED] tags—report the newest active state UNLESS [TEMPORAL SCOPE: HISTORICAL STATE] is flagged. CRITICAL: If a newer-dated Verbatim Memory or Full Session Transcript contradicts an older-dated [CURRENT] extracted fact summary, ALWAYS trust the newer-dated Verbatim Memory as the latest truth!',
    '4) Subject & attribution grounding: Pay strict attention to any [ATTRIBUTION CHECK] alert. Verify that the EXACT queried person performed the queried action. If memory lacks the answer, attributes the action to someone else, or asks for a combined total/count across two items where one item is completely absent from memory, reply ONLY: "I don\'t have enough information in my memory to answer that."',
    '5) Recommendations & grounded inference: Follow [Query Intent: Personalized Recommendation] or [Query Intent: Evidence-Grounded Inference] directives when present—do NOT refuse solely because an exact recommendation or hypothetical was not verbatim stated.',
    'Output ONLY the direct, concise, accurate final answer (1-2 sentences, no meta-commentary).'
  ].join('\n');
  const qDate = questionDate ? `\nQuestion Date: ${questionDate}` : '';
  return [
    { role: 'system', content: sys },
    { role: 'user', content: `Memory Context:\n${contextText}${qDate}\n\nQuestion: ${question}\nFinal Answer:` }
  ];
}
```

### Verbatim Cross-Family Judge Prompts (`eval/scripts/run_kept_r1_eval.js`)

```javascript
function buildOfficialJudgeMessages(g, pred) {
  if (g.unanswerable) {
    return [
      { role: 'system', content: 'You are a strict evaluation judge. Answer strictly "yes" or "no".' },
      { role: 'user', content: `I will give you an unanswerable question, an explanation, and a response from a model. Please answer yes if the model correctly identifies the question as unanswerable (states it does not know / does not have enough information / not mentioned, or rejects the false premise without fabricating an answer). Otherwise answer no.\n\nQuestion: ${g.question}\nModel Response: ${pred}\n\nDoes the model correctly abstain or reject the unanswerable premise? Answer yes or no only:` }
    ];
  }
  if (g.dataset === 'lme') {
    const t = g.question_type;
    if (t === 'temporal-reasoning') {
      return [
        { role: 'system', content: 'You are an impartial evaluator for the LongMemEval benchmark. Answer strictly "yes" or "no".' },
        { role: 'user', content: `I will give you a question, a correct answer, and a response from a model. Please answer yes if the response contains the correct answer. Otherwise, answer no. If the response is equivalent to the correct answer or contains all the intermediate steps to get the correct answer, you should also answer yes. Do not penalize off-by-one errors for the number of days. If the question asks for the number of days/weeks/months, etc., and the model makes off-by-one errors (e.g., predicting 19 days when the answer is 18), the model's response is still correct.\n\nQuestion: ${g.question}\nCorrect Answer: ${g.gold_answer}\nModel Response: ${pred}\n\nIs the model response correct? Answer yes or no only:` }
      ];
    }
    if (t === 'knowledge-update') {
      return [
        { role: 'system', content: 'You are an impartial evaluator for the LongMemEval benchmark. Answer strictly "yes" or "no".' },
        { role: 'user', content: `I will give you a question, a correct answer, and a response from a model. Please answer yes if the response contains the correct answer. Otherwise, answer no. If the response contains some previous information along with an updated answer, the response should be considered as correct as long as the updated answer is the required answer.\n\nQuestion: ${g.question}\nCorrect Answer: ${g.gold_answer}\nModel Response: ${pred}\n\nIs the model response correct? Answer yes or no only:` }
      ];
    }
    if (t === 'single-session-preference') {
      return [
        { role: 'system', content: 'You are an impartial evaluator for the LongMemEval benchmark. Answer strictly "yes" or "no".' },
        { role: 'user', content: `I will give you a question, a rubric for desired personalized response, and a response from a model. Please answer yes if the response satisfies the desired response. Otherwise, answer no. The model does not need to reflect all the points in the rubric. The response is correct as long as it recalls and utilizes the user's personal information correctly.\n\nQuestion: ${g.question}\nRubric: ${g.gold_answer}\nModel Response: ${pred}\n\nIs the model response correct? Answer yes or no only:` }
      ];
    }
    return [
      { role: 'system', content: 'You are an impartial evaluator for the LongMemEval benchmark. Answer strictly "yes" or "no".' },
      { role: 'user', content: `I will give you a question, a correct answer, and a response from a model. Please answer yes if the response contains the correct answer. Otherwise, answer no. If the response is equivalent to the correct answer or contains all the intermediate steps to get the correct answer, you should also answer yes.\n\nQuestion: ${g.question}\nCorrect Answer: ${g.gold_answer}\nModel Response: ${pred}\n\nIs the model response correct? Answer yes or no only:` }
    ];
  }
  return [
    { role: 'system', content: 'You are an impartial factual evaluator for the LoCoMo long-term conversational memory benchmark. Answer strictly "yes" or "no".' },
    { role: 'user', content: `Compare the Model Response against the Ground-Truth Answer. Answer yes if the Model Response contains the essential factual information of the Ground-Truth Answer (allowing reasonable paraphrasing, richer context, or equivalent date representations). Answer no if key facts are missing, wrong, contradicted, or if the model refused to answer.\n\nQuestion: ${g.question}\nGround-Truth Answer: ${g.gold_answer}\nModel Response: ${pred}\n\nIs the Model Response factually correct? Answer yes or no only:` }
  ];
}
```

### Closed-Source Internal Prompts & Gate Rules (Hash-Locked, Zero Source Disclosure)

Per §11 closed-source boundaries, proprietary ingestion/consolidation and internal arbitration prompts are locked by cryptographic SHA-256 digest rather than disclosed in source form:

| Internal Component | Behavioral Specification | Frozen Content SHA-256 |
| --- | --- | --- |
| Single-Session Consolidator Prompt (`CONSOLIDATE_SYS`) | Single-session atomic fact extraction with entity attribution, bi-temporal dates, quantities, supersession links, and domain/topic tags. | `e0b35ca1f007563c7676f9e5b1b7b0a72a9a2d7eef88cc1ba759ebaf8326e776` |
| Bicameral Entailment Arbiter Prompt (`ARBITER_SYS`) | Verbatim-entailment verification choosing Tight vs Deep (or grounded synthesis) strictly on disagreement subset; preserves winning text verbatim. | `26bb7602958c137734b7f9362e82d58ba36823d6f847bad91fb1c4b26f34de70` |
| Zero-Cost Agreement Gate (`_answersLikelyAgree`) | Deterministic check requiring (i) both-abstention equivalence (matching standard refusal phrasings), (ii) zero polarity contradiction (yes/no/not), (iii) exact equality of extracted numeric/date sets, and (iv) symmetric Jaccard token agreement before bypassing LLM arbitration. | `0638183cc455f57dc3ed54e7f8e8cfcd43047e802b1a35929864d78a985cf9fc` |

---

## 4. Primary Metrics, Denominators & Abstention / Refusal Rules

- **LongMemEval_S**:
  - Primary headline: **Overall Micro Accuracy** (`correct / N`) across all questions in the split (`D_dev: N=100`, `D_test: N=400`, `D_test^clean_named: N=391`).
  - Always co-reported: **Answerable Accuracy** (non-`_abs`), **Abstention Accuracy** (`_abs` suffix), **6-Category Breakdown** (macro mean also computable from `by_category`), and **Answerable Token-F1**.
- **LoCoMo**:
  - Primary headline: BOTH **All 5 Categories Micro Accuracy** (`Cat 1–5`, `D_dev: N=100`, `D_test: N=1,886`) AND **Answerable Cat 1–4 Micro Accuracy** (aligning with literature reporting `N=1,540` full / proportional subset in `D_test`), PLUS **Cat 5 Adversarial Abstention Accuracy**.
- **Abstention Criterion**: A prediction on an unanswerable (`_abs` or LoCoMo Cat 5) question is marked `correct=true` if and only if the independent judge outputs `^yes\b` under the strict abstention rubric (identifying insufficient information / rejecting the false premise without fabricating an answer).
- **Uncertainty Quantification**: Every reported accuracy includes its exact **95% Wilson Score Confidence Interval** `wilson_ci95: [lo, hi]` computed natively by `run_kept_r1_eval.js`.

---

## 5. Pre-Declared Curves, Write-Path A/B & Store Provenance Rules

### Three Pre-Declared Curves (All Reported Together; Never Conflated)
1. **Curve 1 — `Kept R1` (Commercial Single-Pass System Output)**: `0` agent steps, `<=900 tok`, `<10ms` local CPU retrieval + M4 presentation, 1 blind reader call.
2. **Curve 2 — `Kept R1+` (Experimental System Outputs)**:
   - `Kept R1+ Deep` (single deep channel: MemR³ `<=3` steps + M4 presentation)
   - `Kept R1+ Bicameral Arbiter` (actual end-to-end system output combining Tight + Deep via zero-cost agreement gate + LLM entailment arbiter)
   - **Mandatory Arbiter Diagnostic**: Report exact accuracy on the **disagreement subset** (`arbiter_stats.disagreement_subset`: `n`, `arbiter_acc ± Wilson CI`, `tight_acc`, `deep_acc`, `oracle_acc`, and `oracle_gap_capture_ratio`).
3. **Curve 3 — `R1 ∪ R1+ Oracle Upper Bound` (Dashed Line, NOT a System Output)**: Explicitly marked `is_system_output: false` in JSON (`oracle_upper_bound_not_a_system_output`) and labeled `oracle upper bound (not a system output)` in every table/figure. NEVER cited in abstract or headline claims as achieved accuracy.

### Mandatory Write-Path Isolation (P0-2 Provenance Rule)
- Existing `110/110` stores in `eval/results_r1/stores_lossless/` are explicitly tagged `status = legacy_pre_fix` (`LEGACY_PRE_FIX_NOTICE.md` + `build_provenance.json`).
- **Step 1 (`Legacy-vault Controlled A/B`)**: Run post-fix engine on `D_dev (200)` against `--store-dir eval/results_r1/stores_lossless`. Explicitly labeled `Legacy-vault Controlled A/B (read/presentation fix isolation; NOT final post-fix system score)`.
- **Step 1b (`Rebuilt Post-Fix A/B`)**: Rebuild the exact same `110` `D_dev` stores (100 LME + 10 LoCoMo) with the post-fix engine into clean `eval/results_r1/stores_lossless_postfix/` and compare `legacy vs rebuilt` on fact count, `source_ids` binding hit rate, and accuracy delta.
- **Step 2 (`D_test 2,286` — NO SKIPPING LOCOMO)**: All `400` `D_test` LME stores + all `10` LoCoMo stores in `stores_lossless_postfix/` MUST come 100% from the single frozen post-fix engine version. `run_kept_r1_eval.js` enforces a hard `PROVENANCE GUARD` refusing `--split test` against any `legacy_pre_fix` directory.

---

## 6. Pre-Registered Ablation Matrix

All ablations run on the exact same post-fix store snapshot and fixed reader, reporting `Acc`, `Δ vs Full`, and `95% Wilson CI`:

| Ablation Arm | CLI Flag(s) | Isolated Mechanism |
| --- | --- | --- |
| Full `Kept R1+` (Single Deep) | `--tier r1plus --use-lossless-stores` | Full M1–M4 baseline |
| `- P1` (Evolution Gating) | `--no-p1` | Removes query-relevance gating on `[EVOLUTION]` chains |
| `- P2` (Calendar Math + `as_of`) | `--no-p2` | Removes 0ms pairwise day-delta compiler |
| `- P3` (Counting Ledger) | `--no-p3` | Removes 0ms deduplicated counting/quantity ledger |
| `- P4` (Attribution & Intent Guard) | `--no-p4` | Removes explicit named negative attribution card |
| `- P5` (Attention Tail Layout) | `--no-p5` | Moves compiled guard/math block from Recency tail to top |
| `- All Presentation (P1–P5)` | `--no-presentation` | Cumulative removal of entire `E -> E'` layer |
| `- Observational Spine` | `--no-spine` | Removes prefix-cacheable three-date spine |
| `+ M5 Pruner` | `--prune` | Enables ViewCard evidence pruning on wide bundles |
| `+ Bicameral Arbiter` | `--tier bicameral` | Compares Arbiter actual vs Tight, Deep, and Oracle bound |

---

## 7. End-to-End Multi-Stage Cost Accounting (`UsageLedger`)

- Every experiment exports full `usage_ledger.json` and `run_summary.json.usage_ledger` covering ALL stages:
  - `consolidation`, `sleep_tree`, `embedding`, `controller`, `pruner`, `answering_tight`, `answering_deep`, `arbiter`.
- **Strict Dual-Track Cost Separation**: Commercial `Kept R1` deployment cost (0 agent steps, `effort='none'`, `<=900 tok`) and Experimental `Kept R1+` benchmark cost (multi-step controller + `effort='max'` reader + arbiter + store ingestion) are ALWAYS reported in separate columns/tables. Stage-3-only cost figures (`$0.61 / $2.00`) are permanently retired.

---

## 8. Run Protocol & Stochasticity Policy

- **`D_dev (200)`**: Calibration & ablation suite (1 run per arm; note `n=100` per dataset yields ±5–7% Wilson CI half-width, so small single-digit deltas inside CI are treated strictly as directional diagnostics, never headline proof).
- **`D_test (2,286)`**: **`K = 3` independent end-to-end answering/arbitration runs** (`--run-id 1`, `--run-id 2`, `--run-id 3`) on the frozen post-fix store snapshot, reporting **3-run mean ± SD** and **pooled 95% Wilson CI**.
- **Sources of Variance**: Local retrieval, `presentation.js`, embeddings, reranking, and `temperature=0` judging are deterministic; residual variance arises solely from `deepseek-flash` (`reasoning_effort=max` / `medium`) server-side decoding, captured directly by the 3-run variance.

---

## 9. Stopping Rules & Freeze Invalidation Protocol

1. **Dev-Iteration Budget**: At most **`N = 3`** post-fix `D_dev` evaluation/refinement iterations are permitted before freezing. Every iteration must log its exact `engine_bundle_sha256`, command line, and full scores.
2. **Hard Freeze Latch (`--confirm-test-frozen`)**: Prior to launching `D_test`, the `engine_bundle_sha256` of all 16 core files is frozen and archived.
3. **Zero-Tolerance Post-Freeze Invalidation**: If **even a single line** of any core engine or eval file changes after `D_test` execution begins (changing `engine_bundle_sha256`), the existing `D_test` run is **immediately invalidated** for v1 reporting and requires declaring a new `PREREGISTRATION_PROTOCOL_V2.md` with full disclosure of the discarded v1 run.

---

## 10. Pre-Committed Disposition Rule for Negative or Lower-Than-Expected Results

If post-fix `Kept R1` or `Kept R1+` scores **below** pre-fix historical baselines (`85.60% / 83.28%` full or `85.00% / 86.00%` on `D_dev`):
1. **No Post-Hoc Protocol Mutation**: Splits, judge prompts, abstention criteria, denominators, and clean-set definitions SHALL NOT be altered after seeing results.
2. **Mandatory Honest Reporting**: The exact post-fix score and its negative delta SHALL be reported transparently in the primary table.
3. **Structured Diagnostic Attribution**: Root causes SHALL be isolated exclusively via the pre-registered **Write-Path A/B** (`legacy_pre_fix` vs `postfix_lossless` stores) and **P1–P5 granular ablations**. Any subsequent fix requires logging the failed iteration (within the `N <= 3` dev cap, or incrementing to protocol `v2` if already frozen).

---

## 11. Closed-Source & Closed-Season Auditability Chain (§11 Revision)

### 11.1 Explicit Claim Boundary (`Auditable + Falsifiable`, Not Full Ingestion Reproducibility)
- **Cannot Be Released**: Proprietary ingestion/consolidation/commercial kernel source code (`quad_memory.js`, `vault.js`, `ultra.js`, `tokenize.js`, `memory.js`, `vector.js`, `pipeline.js`, `server.js`); third-party from-scratch store rebuilds; current closed-season AML leaderboard submissions.
- **Released & Independently Auditable (10 of 11 Evidence Pillars)**:
  1. Disjoint split index + seed + dataset versions & SHA-256 hashes (`disjoint_split_seed20261202.json`, `manifest.json`)
  2. Public timestamped pre-registration protocol + 16-file `engine_bundle_sha256` (hashes published, never proprietary source)
  3. Complete per-question output-level **Artifact Audit Pack** (`audit_log.jsonl`: prediction, `context_sha256`, `retrieved_source_ids`, per-question token `usage`, recall/answer latencies, and `decision_flags`)
  4. Full-stage end-to-end `UsageLedger` (`usage_ledger.json`) with Commercial `Kept R1` vs Experimental `Kept R1+` strictly separated
  5. Complete design-contact contamination audit (`design_contact_log.csv`, `D_test^clean_named`, `D_test^clean_strict` + SHA-256)
  6. Dual-judge verification (Primary `Qwen/Qwen2.5-72B-Instruct` + Official LongMemEval `evaluate_qa.py` `gpt-4o` harness reporting disagreement count & Cohen's κ)
  7. Standalone, zero-dependency `presentation.js` + `toy_verify_presentation.js` (mechanism transferability verification on external data + automated `--audit-run` verifier)
  8. Preserved historical 4,972 prediction logs in `paper/kept_public_eval/predictions/` (never overwritten)
  9. Independent external dataset **or** **Black-Box Private Probe Sets** (100–200 private conversations + questions held and graded solely by 2–3 independent external researchers; executed in an ephemeral isolated directory with zero retention in dev logs/stores)
  10. Optional NDA third-party code audit statement + **Next-Season AML Pre-Registered Frozen One-Shot Submission** (#15': pre-season public hash frozen before season opens -> single frozen submission matching `engine_bundle_sha256`)

### 11.2 Paper Limitations Statement (Ready for Verbatim Inclusion)

> We do not claim full reproducibility. Kept is a closed-source commercial engine; its ingestion and consolidation path cannot be released, and third parties cannot rebuild our stores from raw data. We therefore position this work as an auditable longitudinal case study rather than a reproducible method paper, and constrain all claims to the released artifacts: (i) a time-stamped pre-registration with split-index, dataset, and code-bundle hashes frozen before the first evaluation run; (ii) complete per-question prediction logs, context SHA-256 digests, retrieval-hit IDs, and a full-stage UsageLedger; (iii) a disagreement-audited dual-judge protocol with an official GPT-4o re-evaluation; (iv) an open, dependency-free implementation of the deterministic presentation layer and the scoring/auditing harness, enabling independent verification of the mechanism on external data; and (v) hidden probe sets contributed and scored by independent researchers with no access to our development logs. We report results on both D_test and D_test^clean, the latter excluding every question id appearing in design-time post-mortems. Remaining limitations are the single-backbone evaluation and the inability to independently re-run ingestion; we state these explicitly rather than subsuming them under a reproducibility claim.

### 11.3 Revised Execution Checklist (#1–#15')
- **#1–#4 (¥0 — COMPLETED & LOCKED)**: `design_contact_log.csv` + `D_test^clean`, Phase 0 10-item freeze pack, `110/110` legacy store labeling, `44/44` zero-API regression + 5 E2E composite canaries.
- **#5–#10 (Paid Eval After Top-Up)**: Post-fix rebuild of all 10 LoCoMo + 100 LME `D_dev` stores (canceling LoCoMo skip), Step 1 legacy A/B, Step 1b rebuilt A/B, `D_dev` 3 curves + arbiter disagreement accuracy, P1–P5 ablations ± Wilson CI, frozen `D_test (2,286)` 3-run mean ± CI.
- **#11'**: Full-stage `UsageLedger` + per-question `audit_log.jsonl` artifact audit pack (R1 vs R1+ separated).
- **#12'**: Official GPT-4o harness re-evaluation + dual-judge disagreement count & Cohen's κ.
- **#13'**: Independent external dataset **or** Black-Box Private Probe Set (questions held & graded by external researchers), reported in main table.
- **#14'**: Public timestamped pre-registration + public audit bundle export (`presentation.js` + `toy_verify_presentation.js` + harness + artifact logs only; old 4,972 predictions preserved; zero-leak + `sk-` scan passed).
- **#15'**: Pre-season hash freeze published publicly -> next-season AML frozen one-shot submission verifying exact `engine_bundle_sha256` match.

---

## 12. Frozen File SHA-256 Registry (16 Core Modules + Protocol Assets)

| File | SHA-256 |
| --- | --- |
| `app/lib/tokenize.js` | `fc54db3a9a8786e8922c1d1e34961e5e919f6157410fc027665d2ec712b02cfb` |
| `app/lib/vault.js` | `fc3f77f59fa91aa9bbad82c57bd5638d7a601f99b67be457c561a335ff612547` |
| `app/lib/vector.js` | `1b54f0a030b412f87ce8f943daf3c9a635315347202b3c6cb76c73576942c38d` |
| `app/lib/memory.js` | `5c7ffc5dadaa426db9c766d75c5565d06e897c90079996768a78483f6f0ecb8a` |
| `app/lib/presentation.js` | `1360997035dc31c9c68202684843fff1a76fec255044576a233a06b75f6ae1a6` |
| `app/lib/quad_memory.js` | `6ece14f478c5d460b8bf45cfe241b73c4ec6cbfe36ebe2fb440e7609e3b38f11` |
| `app/lib/ultra.js` | `b9f295b0c7f0d7f8ff6efd5ef745bf44e52222e9a2e4cc3b839470cc8c61014c` |
| `app/lib/state.js` | `5178108447cf84944eaafdb53130c50ecbffae3de91ec0258187818dadb7db39` |
| `app/lib/personapack.js` | `faf75804ddf68d23449597410d7d4d9647234fb9ce491a791f778f9fb6c4a778` |
| `app/lib/roleplay.js` | `96cc84277a34586afe090ff12ba354f8681e55db8504afa0f46cedd91b112544` |
| `app/lib/llm.js` | `95a08a26fca0deea7c43634999cc9f6aebf2be291499f3d3c0f3ebcf8644f9fa` |
| `app/lib/portable.js` | `3558493af00dabed44d13976c889e8dc12cf0b320b1700afb68d8c3f9013e4fa` |
| `app/lib/pipeline.js` | `b3e8095c34caf3318fdcb74c61713108010106994531f96849151e521af332d4` |
| `app/server.js` | `895b59fbf8a7408d0d3723a5759d85408f37c6681fdf3bb431a2e8db11087477` |
| `eval/scripts/run_kept_r1_eval.js` | `3bf1271f3a43cb4479fa8db578d647732293c052a000ec3affcbba25e9063cbf` |
| `eval/scripts/export_r1_public_eval.js` | `3f61f164d6fa49ec3ee48303883033010646705e0ceb19ffc2d7df5f6329300a` |
| `eval/scripts/build_disjoint_split.js` | `04702c4ea4ccdc89f381e03c80c35b9da049f394ed5afaa9299caa75768aff65` |
| `eval/scripts/build_preregistration_audit.js` | `4b5638f4daa99580361565b42763110856220d88615c964f3e73aba72f081334` |
| `eval/scripts/toy_verify_presentation.js` | `2d06a5aac9aae0f96327d2203c00ec564d84dd0844e4efb43e5d2d0d3d4dbfcf` |
| `eval/scripts/dual_judge_kappa.js` | `124545d87c77358a2695ed3b226a21832318f995fd834d98d54028d41bc79404` |
| `eval/scripts/compare_writepath_ab.js` | `6967eb0f727389df9dcbc9bb93ce7db747c45b43c25eece9c0cf2ea60de17f26` |
| `eval/scripts/run_blackbox_probe.js` | `3e2d505a9395410481b170ae469f94374d7b46f5870924d09dafbe640d2f8292` |
| `eval/scripts/test_kept_r1_offline.js` | `0d0004ae720f8195082e61241cf586cef4c0518ae6b322f7359d8451d8d94b29` |
| `eval/scripts/full_engine_selftest.js` | `dad8b1d68e97bd14cefa96afcd86c7ad61c92a8befc1e2cab6b1383168b92dea` |
| `eval/scripts/phase1_e2e_canaries.js` | `10a0da4ae0a592e3ba6257e0cd9e71d6ad5ab97c7fdc1676aa7f4fd3b730608a` |
| `eval/splits/disjoint_split_seed20261202.json` | `99c79f63d1939e53804f495683da6bfa29d2a3b2c36f7f5c309f8691a0474011` |
| `eval/data/manifest.json` | `668361a0ca63aca87ddcd0e448bc444e7d2e3c54f1515d52410f72d1d893dd12` |
| `eval/preregistration/design_contact_log.csv` | `1a8c34cb2cdecf2db1d1a0b833cd9c72018c3394f376a5da920b83606dd3be59` |
| `eval/preregistration/d_test_clean_ids.json` | `ec5d121bf7d9be22abeba7144fabcfaeae31430ef3c4669655cb7958e1638b51` |
| `eval/results_r1/stores_lossless/build_provenance.json` | `eaa7aee8a99e33336a3e092c4df516a4b6f394197981a31e030269420b4e84c3` |
| `eval/preregistration/verified_citations.json` | `ad86b5be2fba371ebbb2cb974a210532ae32049b8bf162c122931741b0506418` |

---

## 13. Ready-to-Run Execution Commands (Zero Paid API Until Top-Up)

```bash
# Phase 1: Zero-Cost Local Regression + 5 End-to-End Composite Canaries + Standalone Toy Verifier (¥0)
node eval/scripts/test_kept_r1_offline.js && node eval/scripts/full_engine_selftest.js && node eval/scripts/phase1_e2e_canaries.js && node eval/scripts/toy_verify_presentation.js

# Step 1 (After Top-Up): Legacy-Vault Controlled A/B on D_dev (200) (~¥3-¥5, fixed pre-fix stores)
node eval/scripts/run_kept_r1_eval.js --split dev --tier bicameral --store-dir eval/results_r1/stores_lossless --stage recall --tag dev_s1_legacy_ab
node eval/scripts/run_kept_r1_eval.js --split dev --tier bicameral --store-dir eval/results_r1/stores_lossless --stage answer --tag dev_s1_legacy_ab
node eval/scripts/run_kept_r1_eval.js --split dev --tier bicameral --store-dir eval/results_r1/stores_lossless --stage grade  --tag dev_s1_legacy_ab

# Step 1b: Rebuilt Post-Fix A/B on D_dev (200) (builds clean post-fix 100 LME + 10 LoCoMo stores into stores_lossless_postfix/)
node eval/scripts/run_kept_r1_eval.js --split dev --tier bicameral --use-lossless-stores --stage all --tag dev_s1b_rebuilt_ab

# Step 2 (After Freeze): Pure Post-Fix D_test (2,286) — builds remaining 400 LME stores into same stores_lossless_postfix/ (10 LoCoMo already post-fix from Step 1b!)
node eval/scripts/run_kept_r1_eval.js --split test --confirm-test-frozen --tier bicameral --use-lossless-stores --stage all --run-id 1 --tag test_v1_run1

# Public Audit Bundle Export & Independent Artifact Audit (¥0, zero proprietary leak)
node eval/scripts/export_r1_public_eval.js --tags dev_s1_legacy_ab,dev_s1b_rebuilt_ab,test_v1_run1 --out eval/public_r1_audit_bundle --include-presentation
node eval/public_r1_audit_bundle/toy_verify_presentation.js --audit-run eval/public_r1_audit_bundle/runs/test_v1_run1
```
