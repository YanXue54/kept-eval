# Independent Third-Party Verification Guide

All prediction files in `predictions/` contain raw model outputs for every question in the unmodified official splits of **LongMemEval_S** (`n = 500`) and **LoCoMo** (`n = 1,986`) across both operating points: **Kept 4.0 (Deep Recall)** and **Kept 2.5 (Commercial, 880 tok, 0 agent steps)** (`4,972` outputs total). No engine source code is required to audit these scores.

## 1. Re-score LongMemEval_S (500/500) with Official `evaluate_qa.py` (`GPT-4o`)

Both `predictions/official_predictions_longmemeval_s_500.jsonl` (Kept 4.0) and `predictions/official_predictions_kept25_longmemeval_s_500.jsonl` (Kept 2.5) match the exact `{"question_id": "...", "hypothesis": "..."}` format expected by [xiaowu0162/LongMemEval](https://github.com/xiaowu0162/LongMemEval):

```bash
git clone https://github.com/xiaowu0162/LongMemEval.git
cd LongMemEval
export OPENAI_API_KEY="sk-..."

# Kept 4.0 (Deep Recall)
python src/evaluation/evaluate_qa.py gpt-4o \
  /path/to/kept-eval/predictions/official_predictions_longmemeval_s_500.jsonl \
  data/longmemeval_s_cleaned.json

# Kept 2.5 (Commercial: 880 tok, 0 agent steps)
python src/evaluation/evaluate_qa.py gpt-4o \
  /path/to/kept-eval/predictions/official_predictions_kept25_longmemeval_s_500.jsonl \
  data/longmemeval_s_cleaned.json
```

## 2. Verify LoCoMo (1,986/1,986) Predictions

Both `predictions/official_predictions_locomo_1986.jsonl` (Kept 4.0) and `predictions/official_predictions_kept25_locomo_1986.jsonl` (Kept 2.5) include `question_id` (`<sample_id>::q<idx>`), `sample_id` (`conv-26` .. `conv-50`), `category` (`1..5`), `question_type`, and `prediction` for all 1,986 items in [snap-research/locomo](https://github.com/snap-research/locomo) `data/locomo10.json`.

You can align each record directly by `sample_id` and question index against `locomo10.json` to recompute normalized SQuAD token F1 and LLM-as-a-Judge accuracy under `gpt-4o-mini`, `gpt-4o`, or `Qwen/Qwen2.5-72B-Instruct`.
