# Role-Aware Post-Retrieval Budgeting for Asymmetric Dialogue Logs (`v2.2`)

**Author:** Guangjin Zhang (`yxue96753@gmail.com`)  
**Preprint PDF:** [`r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf`](./r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf) | **LaTeX Source:** [`main_v2.tex`](./main_v2.tex) & [`references_v2.bib`](./references_v2.bib) | **Editable Fig. 1 (`draw.io`):** [`F1_architecture_boundary.drawio`](./r1_v2_release/manuscript/figures_v2/F1_architecture_boundary.drawio)  
**Licensing:** Source code under [PolyForm Noncommercial 1.0.0](./LICENSE); datasets, logs, figures, and manuscripts under [CC BY-NC 4.0](./LICENSE) (non-commercial research and reproduction only).

---

## Reproducibility Map & Prior-Report Overlap Disclosure

1. **Prior Informal Report Overlap Disclosure:** All `2,486` retrospective questions (`500` LongMemEval\_S + `1,986` LoCoMo), their gold answers, legacy `Kept 4.0` scores (`85.60%` / `83.28%`), and `4,972` per-item outputs were publicly released in our earlier informal report ([`Kept_4.0_Technical_Paper.pdf`](./Kept_4.0_Technical_Paper.pdf), [`predictions/`](./predictions/), [`results/`](./results/)) prior to constructing the disjoint split (`D_dev = 200`, `D_test = 2,286`). Accordingly, the preprint treats all LongMemEval\_S and LoCoMo measurements strictly as **retrospective within-sample exploratory replication**; confirmatory boundary testing comes strictly from the two prospective unseen benchmarks (`PersonaMem-v2` and `CodeMemo`).
2. **Layer A — 100% Open-Source Runnable Conditioning & Harnesses (Tables 3, 5, 6, A3):**
   - [`r1_v2_release/layer_a_scripts/`](./r1_v2_release/layer_a_scripts/) reproduces the standalone Okapi BM25, session-level Dense `BAAI/bge-m3`, turn-level Dense `BAAI/bge-m3` (`44,089` turns), `LLMLingua-2` (default and header-preserved structured), and prospective `PersonaMem-v2` Dense evaluations (`presentation.js` + ARVB conditioning, no proprietary imports).
   - [`editions/`](./editions/) provides a standalone dependency-free Layer A local memory engine (`JSONL` persistence + bilingual BM25 + optional `BAAI/bge-m3`/Ollama dense session retrieval + ARVB).
3. **Layer B — Closed-Core Single-Deployment Self-Case (Tables 2, 7, 8, A1, A4–A6):**
   - The commercial `Kept` desktop storage/index core and multi-step controller (`git commit 163c5b7`, bundle `SHA-256 = 83b8d9beafdd5daed64c7ddf650c2385c81ef8f28cffb97c2969886266331eed`) are **not** included in this repository.
   - Reviewers can audit and re-grade every Layer B output via archived per-item `graded.jsonl` predictions, `UsageLedger` files, and cryptographic checksums in [`r1_v2_release/MANIFEST_SHA256.json`](./r1_v2_release/MANIFEST_SHA256.json).

---

## Summary of Main Findings & Evidence Grades (`v2.2`)

| Evidence Tier | Benchmark & Setup | Primary Observed Outcome | Artifact Location |
| --- | --- | --- | --- |
| **Retrospective Within-Sample (Layer A)** | LongMemEval\_S Dense `BAAI/bge-m3` (`DeepSeek-Flash`, `n = 400`) + `LLMLingua-2` + Turn-Level Dense | `Full ARVB` & `F3 (role-only, α=1.15)` **`83.25%`** (`2.53 ms` CPU), beating `Sym. Q-Window` (`76.17% ± 1.13%`, Holm `p = 0.0055`), default `LLMLingua-2` (`34.75%`, `13.45 s` CPU / `1.05 s` RTX 5070 Ti GPU, Holm `p < 10^-44`), and header-preserved structured `LLMLingua-2` (`75.50%`, `6.63 s` CPU / `480 ms` GPU, Holm `p = 0.00141`); recovers `93.2%` of full Turn-Level Dense (`84.75%`, `44,089` turns, `p = 0.430` n.s.) at zero re-indexing cost | [`r1_v2_release/open_benchmarks/open_dense_bge_m3_llmlingua2/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_llmlingua2/), [`open_turn_dense_bge_m3_test_lme/`](./r1_v2_release/open_benchmarks/open_turn_dense_bge_m3_test_lme/) |
| **Retrospective Within-Sample (Layer A)** | LongMemEval\_S Dense `BAAI/bge-m3` (`GLM-4.5-Air`, `n = 400`) & Okapi BM25 (`DeepSeek-Flash`, `n = 400`) | `GLM-4.5-Air`: Raw `58.00%` → `+ARVB` **`75.00%`** (`+17.00` pt, Holm `p < 10^-9`; formatting `+0.75` pt, `p = 0.807`). BM25: Raw `77.00%` → `+ARVB` **`81.50%`** (`+4.50` pt, Holm `p = 0.0210`) | [`r1_v2_release/open_benchmarks/open_dense_bge_m3_glm45_test_lme/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_glm45_test_lme/) |
| **Prospective Unseen Validation (Layer A)** | `PersonaMem-v2` 32k (`n = 200` distinct personas, exact 4-way MCQ, 0 LLM judge) | **Dense `BAAI/bge-m3` + Reasoning (`DeepSeek-Flash`):** locked ARVB lifts MCQ **`41.00% → 49.00%`** (`+8.00` pt, `+22/-6`, exact `p = 0.0037`, **Holm `p = 0.0298`**, `7/7` categories up). **Dense + Non-Reasoning (`deepseek-chat temp=0`):** null overall (`42.0% → 41.5%`, `p = 1.00`) due to double dissociation (`+8.0` pt on static 6 cats `p = 0.0118` vs. `-26.0` pt on `ask_to_forget` `p = 0.0023` w/o guard). **BM25:** null (`42.5% → 44.5%`, `p = 0.608`) | [`r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/`](./r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/), [`prospective_personamem_v2_dense_nonreasoning_200/`](./r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_nonreasoning_200/) |
| **Prospective Unseen Boundary (Layer A)** | `CodeMemo` Claude Code SE Logs (`n = 153` in pinned commit `ff2f5600`, `66` sessions) | **Safe bypass:** locked gate inactive `0/153` (`153/153` byte-identical to Raw `62.75%`); disabling gate degrades reverse-skew repos (`-1.89` / `-4.00` pt) while lifting `project_01` directionally (`84% → 92%`, exact `p = 0.219`, n.s.) | [`r1_v2_release/open_benchmarks/prospective_codememo_se_153/`](./r1_v2_release/open_benchmarks/prospective_codememo_se_153/) |
| **Retrospective Self-Case (Layer B)** | `Kept` Desktop Engine (`v2.0`, `SHA 83b8d9be`; LME `400`, LoCoMo `1,886` / `k = 10` convs, `2×2` decoupling) | Same-SHA Regime 2 ablations (`n = 100`): null lift for ARVB and scaffolds `P1–P5` (`p ≥ 0.250`). LoCoMo `2×2` decoupling (`R1` / `R1-Wide` / `R1+`): budget widening drives multi-hop (`+8.35` pt macro, `p = 0.0039`, `1.88×` tokens), multi-step search drives single-hop (`+2.89` pt macro, `p = 0.0273`, `11.1×` tokens), and both halves erode Cat 5 adversarial abstention equally (`-1.94` & `-2.30` pt; combined `-4.23` pt, `8/10` convs, Holm `p = 0.0468`) | [`r1_v2_release/runs/test_v2_r1_6000_0step_locomo/`](./r1_v2_release/runs/test_v2_r1_6000_0step_locomo/), [`r1_v2_release/audit_metrics/p0_p1_forensic_audit_v5.json`](./r1_v2_release/audit_metrics/p0_p1_forensic_audit_v5.json) |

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
│   ├── manuscript/                       # Preprint PDF, main_v2.tex, references_v2.bib, figures_v2/
│   ├── layer_a_scripts/                  # Standalone BM25 & Dense BGE-M3 evaluation harnesses
│   ├── open_benchmarks/                  # Per-item JSONL logs for all Layer A & prospective runs
│   ├── d_test_runs/ & runs/              # Per-item Layer B audit JSONLs & UsageLedgers
│   └── audit_metrics/ & preregistration/ # Forensic audit JSONs, splits, and protocol docs
├── Kept_4.0_Technical_Paper.pdf          # Prior informal technical report (preserved untouched)
├── predictions/ & results/               # 4,972 legacy Kept 2.5/4.0 outputs (preserved untouched)
└── preregistration_r1_v1/                # Original timestamped v1.0 pre-registration snapshot
```

For personal non-commercial usage instructions in Chinese (`ARVB-Lite` / `ARVB-Max`), see [`docs/USER_GUIDE_ZH.md`](./docs/USER_GUIDE_ZH.md).
