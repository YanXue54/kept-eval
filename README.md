# Post-Retrieval Context Budgeting for Asymmetric Dialogue Logs (`v3.1`)

**Author:** Guangjin Zhang (`yxue96753@gmail.com`)  
**Preprint PDF (Native TeX Live `pdflatex + bibtex`):** [`r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf`](./r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf) | **LaTeX Source:** [`main_v2.tex`](./main_v2.tex) & [`references_v2.bib`](./references_v2.bib) | **Master Exact-DP P-Value Ledger:** [`pvalue_ledger_v31.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v31.json) | **Editable Fig. 1 (`draw.io`):** [`F1_architecture_boundary.drawio`](./r1_v2_release/manuscript/figures_v2/F1_architecture_boundary.drawio)  
**Pinned Git Tag Tree:** https://github.com/YanXue54/kept-eval/tree/v3.1  
**Licensing:** Layer A source code (`presentation.js`, `toy_verify_presentation.js`, `layer_a_scripts/`, `editions/`, `reconstruct_personamem_v2_200.py`, `compute_dual_human_kappa.py`) is **open-source** under the OSI-approved **[MIT License](./LICENSE)**; the submitted preprint version (`v3.1`) and archived non-commercial datasets, logs, and figures are licensed under **[CC BY-NC 4.0](./LICENSE)**; the commercial Layer B `Kept` desktop core remains closed-source and excluded from this repository.

---

## Reproducibility Map & Prior-Report Overlap Disclosure

1. **Prior Informal Report Overlap Disclosure:** All `2,486` retrospective questions (`500` LongMemEval\_S + `1,986` LoCoMo), their gold answers, legacy `Kept 4.0` scores (`85.60%` / `83.28%`), and `4,972` per-item outputs were publicly released in our earlier non-peer-reviewed technical report ([`Kept_4.0_Technical_Paper.pdf`](./Kept_4.0_Technical_Paper.pdf), [`predictions/`](./predictions/), [`results/`](./results/)) prior to constructing the disjoint split (`D_dev = 200`, `D_test = 2,286`). All LongMemEval\_S and LoCoMo measurements are therefore treated strictly as **retrospective within-sample replication**; out-of-sample generalization rests solely on two unseen external benchmarks (`PersonaMem-v2` and `CodeMemo`) acquired after locking ARVB. Because those external evaluations were added post-lock rather than pre-registered, pooled Holm correction across the `43` formal primary and comparative tests in Tables 5–7 (`m = 43`, excluding the destructive unstructured LLMLingua-2 sanity check `T5-09`) guards formal claims, while post-hoc follow-ups, sensitivity sweeps, and subgroup checks are logged separately under `exploratory_diagnostics` in [`pvalue_ledger_v31.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v31.json).
2. **Layer A — Open-Source Portable Budgeting & Harnesses (MIT License; Tables 3, 5, 6, A3, A9):**
   - [`r1_v2_release/layer_a_scripts/`](./r1_v2_release/layer_a_scripts/) contains MIT-licensed portable harnesses (relative paths, environment-variable API keys `DEEPSEEK_API_KEY` / `SILICONFLOW_API_KEY`, zero local absolute paths, zero proprietary imports) reproducing standalone BM25, session-level Dense `BAAI/bge-m3`, turn-level Dense `BAAI/bge-m3` (`44,089` turns), `LLMLingua-2` (default and header-preserved structured), and prospective `PersonaMem-v2` Dense `3×3` multi-budget (`B ∈ {1200, 3600, 8000}`) evaluations, including a zero-cost `--dry-run` mode.
   - [`r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/`](./r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/) includes `prospective_200_manifest.json` (all 200 CSV row indices, persona IDs, exact A/B/C/D option permutations, query SHA-256 digests, and pinned HF commit `ed956dea41521fc4499acbc63f966e0fd3c053ba`) plus `reconstruct_personamem_v2_200.py` (MIT License) to deterministically reconstruct the exact 200 questions and chat histories from Hugging Face.
   - [`editions/`](./editions/) provides a standalone MIT-licensed, dependency-free Layer A local memory engine (`JSONL` persistence + bilingual BM25 + optional `BAAI/bge-m3`/Ollama dense session retrieval + ARVB).
3. **Layer B — Closed-Core Single-Deployment Desktop Case Study (Tables 2, 7, 8, A1, A4–A6):**
   - The commercial `Kept` desktop storage/index core and multi-step controller are **not** included in this repository; logged provenance metadata (`git commit 163c5b7`, timestamp `2026-12-02 12:13:53 +0800`, 16-file bundle `SHA-256 = 83b8d9beafdd5daed64c7ddf650c2385c81ef8f28cffb97c2969886266331eed`) is recorded in `run_summary.json`.
   - Reviewers can audit and re-grade every Layer B output via archived per-item `graded.jsonl` predictions, `UsageLedger` files, [`pvalue_ledger_v31.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v31.json), the completed two-annotator blinded human audit ([`human_gold_100_annotator2_completed.csv`](./r1_v2_release/preregistration/human_gold_100_annotator2_completed.csv), [`HUMAN_ANNOTATOR_2_KIT.md`](./r1_v2_release/preregistration/HUMAN_ANNOTATOR_2_KIT.md), [`compute_dual_human_kappa.py`](./r1_v2_release/preregistration/compute_dual_human_kappa.py)), and LF-normalized cryptographic checksums in [`r1_v2_release/MANIFEST_SHA256.json`](./r1_v2_release/MANIFEST_SHA256.json).

---

## Summary of Main Findings & Evidence Grades (`v3.1`)

| Evidence Tier | Benchmark & Setup | Primary Observed Outcome | Artifact Location |
| --- | --- | --- | --- |
| **Prospective Out-of-Sample (Layer A, non-preregistered)** | `PersonaMem-v2` 32k Dense `BAAI/bge-m3` (`n = 200` independent personas, exact 4-way MCQ, 0 LLM judge, **`3×3` budget × repeat grid + `max_tokens=8192` 2×2 factorial + `GLM-4.5-Air` reader check**) | **Directional `9/9` over Raw on DeepSeek-Flash; `B = 3,600` clears pooled guard (`m=43`) and Bonferroni; 2×2 factorial & reader-family bounds:** At `B = 3,600`, 3-run `DeepSeek-Flash` rises **`41.17% ± 0.29% → 48.83% ± 1.76%`** (**`+7.67` pt**, exact DP sign-flip **`p = 0.00066`**, Holm `p = 0.0066`, **pooled `m = 43` `p_pool43 = 0.0225`**, strict Bonferroni `0.0285` [`T6-01`]). Raising `max_tokens=8,192` eliminates empty outputs (`0–3/600`; `0/600` Locked ARVB, `2/600` Raw), confirms a truncation-free Locked ARVB vs. Raw lift (`48.50% ± 0.50%` vs. `43.00% ± 1.73%`, `+5.50` pt, `p_DP = 0.0223`; `Sym+lex` vs. Raw `+8.67` pt, `p_DP = 0.000385`), and reveals that capped lexical promotion (`γ = 0.03`) dominates on fixed 10-turn chunks (`Sym+lex 51.67%` vs. `Sym 46.67%`, `+5.00` pt, `p_DP = 0.0345`; `NoGuard 49.67%`, `NoGuard w/o lex 47.33%`). On lighter-thinking `GLM-4.5-Air` (`0/800` empty), Locked ARVB yields only a directional `+3.00` pt overall lift (`42.50% → 45.50%`, `p = 0.471`; `NoGuard 41.50%`) because `+8.00` pt static-preference gains are offset by `-12.00/-16.00` pt `ask_to_forget` interference. No detected gain under turn-level BM25 (`p = 0.608`) or non-thinking `deepseek-chat` (`-0.50` pt, `p = 1.00`) | [`prospective_personamem_v2_dense_200/`](./r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/), [`e1_pm2_factorial_mt8192/`](./r1_v2_release/open_benchmarks/e1_pm2_factorial_mt8192/), [`e2_pm2_dense_glm45_200/`](./r1_v2_release/open_benchmarks/e2_pm2_dense_glm45_200/) (3-run), [`exp_s4a_pm2_qwen3_14b_200/`](./r1_v2_release/open_benchmarks/exp_s4a_pm2_qwen3_14b_200/), [`exp_s1_pm2_raw_arvb_mt8192/`](./r1_v2_release/open_benchmarks/exp_s1_pm2_raw_arvb_mt8192/) |
| **Prospective Two-Sided Skew-Gate Test (Layer A)** | `CodeMemo` Claude Code SE Logs (`n = 153` across `3` repos in commit `ff2f5600`, `66` sessions; turn-level BM25 + post-hoc 10-turn chunk Dense `BAAI/bge-m3`, **unified `Qwen/Qwen2.5-72B-Instruct` judge**) | **Safe bypass `153/153` on both retrievers; prevents `-7.19 / -10.68` pt dense collapse:** Under BM25, locked gate bypasses `153/153` (`62.75%`). Under chunk-level Dense `BAAI/bge-m3` graded uniformly by `Qwen/Qwen2.5-72B-Instruct` (cross-judge agreement vs. `deepseek-chat`: **`91.94%`, `κ = 0.8331`**), locked gate bypasses `153/153` (`60.13%`), while forcing ARVB drops accuracy to **`52.94%`** (**`-7.19` pt**, item `p = 0.0614`, **36-session cluster `p = 0.0176`**; reverse-skew `P02+P03`: **`46.60% → 35.92%`, `-10.68` pt**, item **`p = 0.0433`**, **22-session cluster `p = 0.0078`**; `P01 = 88.0%` identical across all 3 arms) | [`prospective_codememo_se_153/`](./r1_v2_release/open_benchmarks/prospective_codememo_se_153/), [`prospective_codememo_dense_153/`](./r1_v2_release/open_benchmarks/prospective_codememo_dense_153/) |
| **Retrospective Within-Sample (Layer A)** | LongMemEval\_S Dense `BAAI/bge-m3` (`DeepSeek-Flash`, `n = 400`) + `LLMLingua-2` + Turn-Level Dense + Length & Chronological Controls | `Full ARVB` **`83.25%` Run 1 / `84.50% ± 1.25%` 3-run** (Maj-2/3 `85.50%`, symmetric 3-run vs. Sym `+8.33` pt, `p_DP = 2.6e-7`; beats `Raw skip-to-fit` `67.75%` by `+15.50/+17.75` pt) & `F3 (role-only, α=1.15)` **`83.25%`** (`1.91 ms` warm median / `1.97 ms` Pass-1 unwarmed CPU stage latency; proxy `cl100k_base` mean `3,053` BPE, `0.50%` overflow tail), beating header-preserved `LLMLingua-2` (`75.50%`, `480.1 ms` RTX 5070 Ti GPU / `6.63 s` FP32 CPU, `251×` GPU speedup, Holm `p = 0.0015`, pooled `p = 0.0042`) and `Sym. Q-Window` (`76.17% ± 1.13%`, Run 1 Holm `p = 0.0060`). Controls: unbounded `Role-Blind Length Damping` (`81.75%`) collapses `-17.78` pt on `single-session-assistant` (`p = 0.0078`), bounded `Length-Boost (|u| ≤ 550)` matches ARVB (`84.25%`, `p = 0.572`), and `ARVB + Chronological` stays neutral (`83.00%`, `p = 1.00`, `+0.03 ms` CPU). Trails Turn-Level Dense (`84.75%`, `44,089` turns / `1.41 s`/history) by `-1.50` pt (`p = 1.00`) | [`open_dense_bge_m3_llmlingua2/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_llmlingua2/), [`open_turn_dense_bge_m3_test_lme/`](./r1_v2_release/open_benchmarks/open_turn_dense_bge_m3_test_lme/), [`e3_e5_lme_dense_controls/`](./r1_v2_release/open_benchmarks/e3_e5_lme_dense_controls/), [`exp_s2_s3_lme_arvb3_skipfit/`](./r1_v2_release/open_benchmarks/exp_s2_s3_lme_arvb3_skipfit/) |
| **Retrospective Within-Sample (Layer A)** | LongMemEval\_S Dense (`GLM-4.5-Air`, `n = 400`) & Okapi BM25 (`DeepSeek-Flash`, `n = 400`) | `GLM-4.5-Air`: Raw `58.00%` → `+ARVB` **`75.00%`** (`+17.00` pt, Holm `p = 2.5e-10`; scaffolds `+0.75` pt, `p = 0.807`). BM25: Raw `77.00%` → `+ARVB` **`81.50%`** (`+4.50` pt, within-family Holm `p = 0.0231`, pooled `p_pool43 = 0.0652` [`T5-01`]) | [`open_dense_bge_m3_glm45_test_lme/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_glm45_test_lme/) |
| **Retrospective Case Study (Layer B)** | `Kept` Desktop Engine (`v2.0`, `SHA 83b8d9be`; LME `400` / `391` audit-named, LoCoMo `1,886` / `k = 10` convs, **3-configuration sequential comparison**) | Same-SHA Regime 2 ablations (`n = 100`): no detected lift for ARVB (`94/100` vs `94/100` in R1+, `0/100` prompts altered in R1) or scaffolds `P1–P5` (`p ≥ 0.250`). LME `R1 → R1+`: `+5.83` pt 3-run mean (`p = 0.00012`) and `+6.25` pt Maj-2/3 (`+33/-8`, exact `p = 0.00011`, Holm `0.00090`, pooled `0.0042`; `n = 391` `D_test^audit_named`: `90.54% ± 0.44%`). LoCoMo 3-config sequential comparison (`R1` / `R1-Wide` / `R1+`, missing `(900, ≤3)` cell): widening at 0 steps drives multi-hop (`+8.35` pt macro, `p = 0.0039`, `1.88×` input tokens); adding ≤3 steps at `6,000` tok drives single-hop (`+2.89` pt macro, `p = 0.0273`, `11.1×` total input tokens); Cat 5 abstention drops `-4.23` macro pt (`8/10` convs, within-family Holm `p = 0.0312`) | [`r1_v2_release/runs/test_v2_r1_6000_0step_locomo/`](./r1_v2_release/runs/test_v2_r1_6000_0step_locomo/), [`r1_v2_release/audit_metrics/pvalue_ledger_v31.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v31.json) |

---

## Offline Verification Commands (Zero API Keys Required)

```bash
# 1. Verify Layer A budgeting, standalone open-retriever self-tests, PersonaMem-v2 dry-run, and Annotator-2 kappa script
cd r1_v2_release
node toy_verify_presentation.js
node layer_a_scripts/eval_open_retriever_plugin.js --self-test
node layer_a_scripts/run_prospective_personamem_v2_dense.js --dry-run
python3 preregistration/compute_dual_human_kappa.py --self-test

# 2. Verify standalone Layer A local memory engine (12 offline checks, MIT License)
cd ..
node editions/test_editions.js

# 3. Verify LF-normalized SHA-256 checksums across all release artifacts
python3 -c "import json,hashlib,pathlib; m=json.loads(open('r1_v2_release/MANIFEST_SHA256.json').read()); bad=[f['path'] for f in m['files'] if hashlib.sha256((pathlib.Path('r1_v2_release')/f['path']).read_bytes()).hexdigest()!=f['sha256']]; print('VERIFIED:', len(m['files']), 'MISMATCH:', len(bad)); assert not bad"
```

---

## Repository Structure

```text
kept-eval/
├── .gitattributes                        # Enforces LF line endings for reproducible cross-OS SHA-256 hashes
├── LICENSE                               # MIT License (open-source Layer A code) + CC BY-NC 4.0 (preprint v3.1 & data/logs)
├── README.md                             # Academic replication & audit overview (this file)
├── VERIFY.md                             # Legacy Kept 2.5/4.0 LongMemEval re-scoring commands
├── docs/USER_GUIDE_ZH.md                 # Chinese personal-user guide for Layer A editions (MIT)
├── editions/                             # Standalone Layer A local memory engine (MIT License)
├── r1_v2_release/                        # LF SHA-256-indexed release bundle (MANIFEST_SHA256.json)
│   ├── LICENSE & README.md               # Mirrors root MIT (Layer A code) + CC BY-NC 4.0 (preprint & data) policy
│   ├── manuscript/                       # Native pdflatex PDF, main_v2.tex, references_v2.bib, Overleaf ZIP, figures_v2/
│   ├── layer_a_scripts/                  # Portable BM25, Dense BGE-M3, LLMLingua-2, PersonaMem-v2 & figure harnesses (MIT)
│   ├── open_benchmarks/                  # Per-item JSONL logs, PersonaMem-v2 200-item manifest, CodeMemo BM25 & Dense
│   ├── d_test_runs/ & runs/              # Per-item Layer B audit JSONLs & UsageLedgers
│   └── audit_metrics/ & preregistration/ # Master pvalue_ledger_v31.json, splits, protocols, & blinded Annotator-2 kit
├── Kept_4.0_Technical_Paper.pdf          # Prior informal technical report (preserved untouched)
├── predictions/ & results/               # 4,972 legacy Kept 2.5/4.0 outputs (preserved untouched)
└── preregistration_r1_v1/                # Original timestamped v1.0 pre-registration snapshot
```

For personal usage instructions in Chinese (`ARVB-Lite` / `ARVB-Max`), see [`docs/USER_GUIDE_ZH.md`](./docs/USER_GUIDE_ZH.md).
