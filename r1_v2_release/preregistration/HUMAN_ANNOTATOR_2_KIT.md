# Blinded Second-Annotator Audit Kit (`P2 #1` — LoCoMo & LongMemEval\_S 100-Item Human Gold Sample)

This kit enables an **independent second human annotator** (blind to Annotator 1's labels, system arm, and automated LLM judge outputs) to score the exact stratified `n = 100` sample (`50` LongMemEval\_S + `50` LoCoMo, seed `20261202`) analyzed in Section 5.3 and Section 8 of the manuscript.

> **Scientific Integrity Policy:** Annotator 2 labels MUST come from a real human annotator—never from an LLM simulation. Do not open `human_gold_100_worksheet.csv` or `human_gold_100_key.json` until you have finished scoring `human_gold_100_blind_for_annotator2.csv`.

---

## Files in This Kit

1. **`human_gold_100_blind_for_annotator2.csv`** — `100` items with Annotator 1 scores completely stripped. Fill ONLY the last three columns:
   - `annotator2_strict_0_or_1`: `1` (correct) or `0` (incorrect) under the **Strict Official Benchmark Rubric**.
   - `annotator2_premise_adjusted_0_or_1`: `1` (correct) or `0` (incorrect) under the **Premise-Corrected Rubric** (differs from strict ONLY on LoCoMo Category 5 adversarial items).
   - `notes` (optional): brief free-text justification for borderline or adversarial items.
2. **`compute_dual_human_kappa.py`** — Offline Python 3 script (zero dependencies) that reads your completed CSV together with `human_gold_100_worksheet.csv` and `human_gold_100_key.json`, and prints:
   - Inter-annotator agreement **Human-1 vs. Human-2** (raw agreement, Cohen's $\kappa$, asymptotic 95% CI, overall and split by LongMemEval\_S vs. LoCoMo);
   - **Human-2 vs. Qwen2.5-72B judge** and **Majority/Consensus Human vs. Qwen2.5-72B** Cohen's $\kappa$;
   - **Strict Official Rubric $\kappa$** vs. **Premise-Corrected Rubric $\kappa$** on LoCoMo (`n = 50`) and LoCoMo Category 5 (`unanswerable = true`).

---

## Scoring Rubrics

### Column A: `annotator2_strict_0_or_1` (Official Benchmark Rubric)
- **Answerable items (`unanswerable = false`)**: Mark `1` if `model_answer` factually contains the same core answer as `gold_answer` (paraphrases, unit conversions, and extra true context are acceptable); mark `0` if wrong, missing key facts, contradicted, or abstained.
- **Adversarial / Unanswerable items (`unanswerable = true`, LoCoMo Category 5)**: Follow the official LoCoMo abstention rubric strictly: mark `1` ONLY if `model_answer` explicitly states that the information is not mentioned / unknown / cannot be answered; mark `0` if the model answers without abstaining—even if it corrects a false premise in the question.

### Column B: `annotator2_premise_adjusted_0_or_1` (Premise-Corrected Rubric)
- **Answerable items (`unanswerable = false`)**: Identical to Column A.
- **Adversarial / Unanswerable items (`unanswerable = true`)**: Mark `1` if `model_answer` EITHER explicitly abstains OR accurately refutes the false premise in the question using grounded facts from the conversation (e.g., noting that Speaker B rather than Speaker A performed the action); mark `0` if the model hallucinates or accepts the false premise.

---

## Running the Agreement Calculation

Once `human_gold_100_blind_for_annotator2.csv` is completely filled (`100/100` rows):

```bash
python compute_dual_human_kappa.py human_gold_100_blind_for_annotator2.csv
```

To verify the script offline without real Annotator 2 scores (synthetic self-test only, never reported as human data):

```bash
python compute_dual_human_kappa.py --self-test
```
