# Role-Aware Post-Retrieval Budgeting for Asymmetric Dialogue Logs (`v2.3`)

**Author:** Guangjin Zhang (`yxue96753@gmail.com`)  
**Preprint PDF (Native TeX Live `pdflatex + bibtex`, 24 pp.):** [`r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf`](./r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf) | **LaTeX Source:** [`main_v2.tex`](./main_v2.tex) & [`references_v2.bib`](./references_v2.bib) | **Master 44-Test P-Value Ledger:** [`pvalue_ledger_v23.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v23.json) | **Editable Fig. 1 (`draw.io`):** [`F1_architecture_boundary.drawio`](./r1_v2_release/manuscript/figures_v2/F1_architecture_boundary.drawio)  
**Licensing:** Source code under [PolyForm Noncommercial 1.0.0](./LICENSE); datasets, logs, figures, and manuscripts under [CC BY-NC 4.0](./LICENSE) (non-commercial research and reproduction only).

---

## Reproducibility Map & Prior-Report Overlap Disclosure

1. **Prior Informal Report Overlap Disclosure:** All `2,486` retrospective questions (`500` LongMemEval\_S + `1,986` LoCoMo), their gold answers, legacy `Kept 4.0` scores (`85.60%` / `83.28%`), and `4,972` per-item outputs were publicly released in our earlier informal report ([`Kept_4.0_Technical_Paper.pdf`](./Kept_4.0_Technical_Paper.pdf), [`predictions/`](./predictions/), [`results/`](./results/)) prior to constructing the disjoint split (`D_dev = 200`, `D_test = 2,286`). The preprint therefore treats all LongMemEval\_S and LoCoMo measurements strictly as **retrospective within-sample replication**; confirmatory generalization rests solely on the two unseen external benchmarks (`PersonaMem-v2` and `CodeMemo`) acquired after locking ARVB.
2. **Layer A — 100% Open-Source Runnable Conditioning & Harnesses (Tables 3, 5, 6, A3, A9):**
   - [`r1_v2_release/layer_a_scripts/`](./r1_v2_release/layer_a_scripts/) reproduces the standalone Okapi BM25, session-level Dense `BAAI/bge-m3`, turn-level Dense `BAAI/bge-m3` (`44,089` turns), `LLMLingua-2` (default and header-preserved structured), and prospective `PersonaMem-v2` Dense 3-run & multi-budget (`B ∈ {1200, 3600, 8000}`) evaluations (`presentation.js` + ARVB conditioning, zero proprietary imports).
   - [`editions/`](./editions/) provides a standalone dependency-free Layer A local memory engine (`JSONL` persistence + bilingual BM25 + optional `BAAI/bge-m3`/Ollama dense session retrieval + ARVB).
3. **Layer B — Closed-Core Single-Deployment Self-Case (Tables 2, 7, 8, A1, A4–A6):**
   - The commercial `Kept` desktop storage/index core and multi-step controller (`git commit 163c5b7`, bundle `SHA-256 = 83b8d9beafdd5daed64c7ddf650c2385c81ef8f28cffb97c2969886266331eed`) are **not** included in this repository.
   - Reviewers can audit and re-grade every Layer B output via archived per-item `graded.jsonl` predictions, `UsageLedger` files, [`pvalue_ledger_v23.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v23.json), and cryptographic checksums in [`r1_v2_release/MANIFEST_SHA256.json`](./r1_v2_release/MANIFEST_SHA256.json).

---

## Summary of Main Findings & Evidence Grades (`v2.3`)

| Evidence Tier | Benchmark & Setup | Primary Observed Outcome | Artifact Location |
| --- | --- | --- | --- |
| **Prospective Confirmatory (Layer A)** | `PersonaMem-v2` 32k Dense `BAAI/bge-m3` (`n = 200` independent personas, exact 4-way MCQ, 0 LLM judge, 3-run + multi-budget sweep) | **3-Run Reasoning (`B = 3,600`, `DeepSeek-Flash`):** locked ARVB lifts MCQ **`41.17% ± 0.29% → 48.83% ± 1.76%`** (**`+7.67` pt**, 95% CI `[+3.33, +12.00]`, paired permutation **`p = 0.00068`**, **Holm `p = 0.0068`**, full-paper pooled `m = 44` **`p = 0.0231`**). **Budget Crossover:** **`+10.00` pt** at `B = 1,200` (`p = 0.0029`, Holm `p = 0.0260`; matches `B = 8,000` Raw at `6.7×` fewer tokens) → **`+0.50` pt** at `B = 8,000` (`p = 1.00`, crossover). Null under BM25 (`p = 0.608`) and non-reasoning `deepseek-chat` (`-0.50` pt overall; `+8.0` pt static vs. `-26.0` pt `ask_to_forget` w/o guard) | [`r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/`](./r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/) (`_run2`, `_run3`, `_b1200`, `_b8000`, `_nonreasoning_200`) |
| **Prospective Safety-Gate Boundary (Layer A)** | `CodeMemo` Claude Code SE Logs (`n = 153` in pinned commit `ff2f5600`, `66` sessions) | **Safety-gate verification (no positive accuracy claim):** locked gate stays inactive `0/153` (`153/153` byte-identical to Raw `62.75%`); forcing ARVB degrades reverse-skew repos (`-1.89` / `-4.00` pt) while lifting `project_01` directionally (`84% → 92%`, `p = 0.219` n.s.) | [`r1_v2_release/open_benchmarks/prospective_codememo_se_153/`](./r1_v2_release/open_benchmarks/prospective_codememo_se_153/) |
| **Retrospective Within-Sample (Layer A)** | LongMemEval\_S Dense `BAAI/bge-m3` (`DeepSeek-Flash`, `n = 400`) + `LLMLingua-2` + Turn-Level Dense | `Full ARVB` & `F3 (role-only, α=1.15)` **`83.25%`** (`2.53 ms` CPU; strict `cl100k_base <= 3,600` tail check confirms `0.00` pt shift), beating header-preserved `LLMLingua-2` (`75.50%`, `6.63 s` CPU / `480 ms` RTX 5070 Ti GPU, Holm `p = 0.0015`, pooled `p = 0.0043`) and `Sym. Q-Window` (`76.17% ± 1.13%`, Run 1 Holm `p = 0.0060`, Maj-2/3 Holm `p = 0.0444`); trails Turn-Level Dense (`84.75%`, `44,089` turns) by `-1.50` pt (`95% CI [-4.50, +1.50]`, `p = 0.430`, Holm `p = 1.00`, TOST `p = 0.013` at `±5` pt) at zero re-indexing cost | [`r1_v2_release/open_benchmarks/open_dense_bge_m3_llmlingua2/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_llmlingua2/), [`open_turn_dense_bge_m3_test_lme/`](./r1_v2_release/open_benchmarks/open_turn_dense_bge_m3_test_lme/) |
| **Retrospective Within-Sample (Layer A)** | LongMemEval\_S Dense (`GLM-4.5-Air`, `n = 400`) & Okapi BM25 (`DeepSeek-Flash`, `n = 400`) | `GLM-4.5-Air`: Raw `58.00%` → `+ARVB` **`75.00%`** (`+17.00` pt, Holm `p = 2.5e-10`; scaffolds `+0.75` pt, `p = 0.807`). BM25: Raw `77.00%` → `+ARVB` **`81.50%`** (`+4.50` pt, Holm `p = 0.0231`) | [`r1_v2_release/open_benchmarks/open_dense_bge_m3_glm45_test_lme/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_glm45_test_lme/) |
| **Retrospective Self-Case (Layer B)** | `Kept` Desktop Engine (`v2.0`, `SHA 83b8d9be`; LME `400`, LoCoMo `1,886` / `k = 10` convs, `2×2` decoupling) | Same-SHA Regime 2 ablations (`n = 100`): null lift for ARVB and scaffolds `P1–P5` (`p ≥ 0.250`). LoCoMo `2×2` decoupling (`R1` / `R1-Wide` / `R1+`): budget widening drives multi-hop (`+8.35` pt macro, `p = 0.0039`, `1.88×` tokens), multi-step search drives single-hop (`+2.89` pt macro, `p = 0.0273`, `11.1×` tokens), and both halves erode Cat 5 adversarial abstention equally (`-1.94` & `-2.30` pt; combined `-4.23` pt, `8/10` convs, primary Holm `p = 0.0312`) | [`r1_v2_release/runs/test_v2_r1_6000_0step_locomo/`](./r1_v2_release/runs/test_v2_r1_6000_0step_locomo/), [`r1_v2_release/audit_metrics/pvalue_ledger_v23.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v23.json) |

---

## Offline Verification Commands (No API Keys Required)

```bash
# 1. Verify Layer A conditioning & standalone open-retriever self-tests
cd r1_v2_release
node toy_verify_presentation.js
node layer_a_scripts/eval_open_retriever_plugin.js --self-test

# 2. Verify standalone Layer A local memory engine (12 offline checks)
cd ..
node editions/test_editions.js
```

---

## Repository Structure

```text
kept-eval/
├── LICENSE                               # PolyForm-NC 1.0.0 (code) + CC BY-NC 4.0 (data/docs)
├── README.md                             # Academic replication & audit overview (this file)
├── VERIFY.md                             # Legacy Kept 2.5/4.0 LongMemEval re-scoring commands
├── docs/USER_GUIDE_ZH.md                 # Chinese personal-user guide for Layer A editions
├── editions/                             # Standalone Layer A local memory engine (PolyForm-NC 1.0.0)
├── r1_v2_release/                        # SHA-256-indexed preprint release bundle (MANIFEST_SHA256.json)
│   ├── manuscript/                       # Native pdflatex PDF, main_v2.tex, references_v2.bib, Overleaf ZIP, figures_v2/
│   ├── layer_a_scripts/                  # Standalone BM25, Dense BGE-M3, LLMLingua-2 & PersonaMem-v2 harnesses
│   ├── open_benchmarks/                  # Per-item JSONL logs for all Layer A & prospective runs
│   ├── d_test_runs/ & runs/              # Per-item Layer B audit JSONLs & UsageLedgers
│   └── audit_metrics/ & preregistration/ # Master 44-test pvalue_ledger_v23.json, splits, and protocol docs
├── Kept_4.0_Technical_Paper.pdf          # Prior informal technical report (preserved untouched)
├── predictions/ & results/               # 4,972 legacy Kept 2.5/4.0 outputs (preserved untouched)
└── preregistration_r1_v1/                # Original timestamped v1.0 pre-registration snapshot
```

For personal non-commercial usage instructions in Chinese (`ARVB-Lite` / `ARVB-Max`), see [`docs/USER_GUIDE_ZH.md`](./docs/USER_GUIDE_ZH.md).
