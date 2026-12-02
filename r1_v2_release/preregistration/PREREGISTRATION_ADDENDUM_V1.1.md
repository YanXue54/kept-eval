# Kept R1 / R1+ Pre-Registration Addendum v1.1 (Frozen Prior to Post-Review Follow-Up Runs)

- **Frozen Timestamp (UTC)**: `2026-12-02T08:35:00Z`
- **Parent Protocol**: `eval/preregistration/PREREGISTRATION_PROTOCOL_V1.md` (SHA-256: `1afee21e84ca814de453bd9c212e29284a6aabfcac628c0b1122a5e01268c8f6`)
- **Governance**: Issued in response to Step 0 Final Review (`paper/review_board/workbuddy_direction_plan.md` v1.1, items `A1`, `A3`, `A5`, `A6`, `②`, `③`). **Zero follow-up runs covered by this addendum have been executed prior to this timestamp.**

---

## 1. Rule A3 — Pre-Registered LoCoMo `D_test (n = 1,886)` Version Selection Decision Tree

Before executing `Kept R1+` under frozen commit `v2.0` (`83b8d9beafdd5daed64c7ddf650c2385c81ef8f28cffb97c2969886266331eed`) on full LoCoMo `D_test` (`n = 1,886`, 100% post-fix stores `stores_lossless_postfix`), the primary table commit (`v1.1 7ed14c86` at `85.84%`, `95% Wilson CI [84.20%, 87.34%]` vs `v2.0 83b8d9be`) is locked strictly to the following decision tree:

1. **Branch 1 (`acc_v2.0 >= 85.84%`)**: Primary LoCoMo `D_test` table switches to `v2.0 (83b8d9be)`, giving the manuscript a single unified frozen SHA across both benchmarks; `v1.1 (7ed14c86)` moves to the Version Sensitivity Table.
2. **Branch 2 (`0 < 85.84% - acc_v2.0 <= 0.50 pt` AND overlapping 95% Wilson CIs)**: Primary LoCoMo `D_test` table switches to `v2.0 (83b8d9be)` and explicitly states *"no statistically significant difference was observed between v1.1 and v2.0"* (also reporting paired McNemar $p$-value). **Forbidden wording**: never claim *"statistically indistinguishable"* or *"equivalent versions"*.
3. **Branch 3 (`85.84% - acc_v2.0 > 0.50 pt`)**: Retain `v1.1 (7ed14c86)` in the primary LoCoMo `D_test` table, report `v2.0 (83b8d9be)` alongside it in the Version Sensitivity Table, and provide an explicit causal failure analysis explaining why `v2.0` regressed on LoCoMo (never use euphemisms such as *"longitudinal version evolution"*).

---

## 2. Rule A5 — Pre-Registered `Kept 4.0` Multi-Run Baseline Provenance & Pairing Protocol

### 2.1 Verified Disk Provenance (`M2` Audit — Completed `2026-12-02T08:31:57Z`)
- **Historical Run File**: `eval/results_v9_full/graded_kept40_2486.jsonl` + `kept40_bundles_2486.jsonl` + `kept40_full_2486_scoreboard.json` (`2026-11-30T20:15:47Z`, single run, reader `deepseek-flash max`, judge `Qwen/Qwen2.5-72B-Instruct`).
- **Store Set**: Legacy multi-session-batched `eval/results_v7/quad_stores` (`510` stores: `18.22` avg sessions/store, `100.27` avg facts/store, `72.69` unique `source_ids`/store, `29.47%` [`15,069/51,139`] `slice(0,4)` greeting-clone defect rate, `0` spine entries).
- **Mandatory Attribution Boundary**: Because `Kept 4.0` used legacy `eval/results_v7/quad_stores` while `Kept R1/R1+` used post-fix `eval/results_r1/stores_lossless_postfix` (`47.33` sessions/store, `300.57` facts/store, `0.08%` clone rate), **all end-to-end deltas between `Kept R1+` and `Kept 4.0` include the write-path repair and MUST NOT be attributed solely to the conditioning layer `E → E'`**. Pure attribution of `E → E'` is isolated strictly by (a) same-corpus open-source retriever plug-in experiments (`BM25` + `Dense BGE-M3`) and (b) same-store `D_dev` ablations.

### 2.2 Multi-Run Pairing Rule (Locked Prior to Executing Runs 2 & 3 of `Kept 4.0` on LME `D_test n = 400`)
To match 3-run `Kept R1+` (`Run 1/2/3`) against 3-run `Kept 4.0` (existing `Run 1` from `graded_kept40_2486.jsonl` + newly executed `Run 2` & `Run 3` answering from the exact cached `kept40_bundles_2486.jsonl` LME `D_test n = 400` bundles with identical reader & `Qwen/Qwen2.5-72B-Instruct` judge), we pre-register reporting **all three** statistics jointly (zero cherry-picking):
1. **Run-indexed paired McNemar (`χ²_cc` and two-sided `p`)**: `R1+ Run k` vs `Kept 4.0 Run k` for `k = 1, 2, 3`.
2. **3-run Mean ± SD difference**: `mean(R1+) - mean(Kept 4.0)` with propagated standard error $\text{SE}_{\Delta} = \sqrt{s_1^2/3 + s_2^2/3}$.
3. **Item-level 2-of-3 majority-vote paired McNemar**: per-item `maj(R1+)` vs `maj(Kept 4.0)` across all `n = 400` items.

---

## 3. Rule A6 — `--no-p1` & `--no-p5` Single-Module Ablation Convergence Rule

Run `v2.0 (83b8d9be)` on `D_dev` (`LME n = 100` on same legacy ablation baseline store set as `abl_v2_*` + `LoCoMo n = 100` on `stores_lossless_postfix`) with `--no-p1` and `--no-p5`.
- Report all observed deltas honestly (whether positive, zero, or negative).
- If `P1` and/or `P5` produce `<= 0` net accuracy gain on both `D_dev` benchmarks, method prose and contribution statements MUST converge from *"five active modules"* to *"active rules + structural safety guards"*.

---

## 4. Rule ② — Second Open-Source Retriever (`Dense / BAAI/bge-m3`) Protocol

Extend 100% open-source `eval/scripts/eval_open_retriever_plugin.js` (zero Kept core imports) with a textbook dense retriever using `BAAI/bge-m3` cosine similarity over raw turns on frozen `LongMemEval_S D_test (n = 400)`, keeping reader (`deepseek-flash max`), budget (`maxTokens = 3600`), and judge (`Qwen/Qwen2.5-72B-Instruct`) identical to the BM25 experiment:
- **Arm 1 (`dense_raw`)**: Vanilla top-k dense turns `E`.
- **Arm 2 (`dense_arvb`)**: Same dense retrieval + 0 ms `ARVB`.
- **Arm 3 (`dense_arvb_pres`)**: Same dense retrieval + 0 ms `ARVB` + standalone `presentation.js` (`E → E'`).
- Report accuracy, 95% Wilson CI, and continuity-corrected paired McNemar (`Arm 1 → Arm 2` and `Arm 1 → Arm 3`).

---

## 5. Rule A1 — DeepSeek–Qwen Cross-Judge Cohen's $\kappa$ + Human-Gold Anchor Protocol

- **Sample**: Deterministic stratified sample `n = 200` (`100` from LME `D_test` Run 3 + `100` from LoCoMo `D_test` Run 1, stratified across categories, fixed `seed = 20261202`).
- **Judges**: Primary metric judge remains `Qwen/Qwen2.5-72B-Instruct` (unchanged); independent cross-judge uses `deepseek-chat` with an independent adjudication prompt (never replaces primary metric).
- **Reported Outputs**: Disagreement count, raw agreement rate, Cohen's $\kappa$ with 95% CI, directional self-evaluation bias (`DeepSeek stricter vs lenient` relative to Qwen), and an exported blind `n = 100` worksheet (`paper/review_board/human_gold_100_worksheet.csv`) for dual-annotator human gold verification.
