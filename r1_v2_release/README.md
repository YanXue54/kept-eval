# Kept Evaluation & Layer A Replication Package (`v3.1`)

> **Dual License Notice:** Layer A source code, portable harnesses, and verification scripts (`presentation.js`, `toy_verify_presentation.js`, `layer_a_scripts/`, `reconstruct_personamem_v2_200.py`, `compute_dual_human_kappa.py`) are open-source under the OSI-approved **MIT License** (permitting academic and commercial use). The submitted preprint version (`v3.1`), figures, archived evaluation logs, split manifests, and audit worksheets are licensed under **CC BY-NC 4.0** for non-commercial research and peer review (see [LICENSE](./LICENSE)).

Replication artifacts for *"Post-Retrieval Context Budgeting for Asymmetric Dialogue Logs: An Empirical Study Across Open Retrievers and Pre-Extracted Memory Stores"* (Guangjin Zhang, 2026; release tag `v3.1`).

## Layer A vs. Layer B Boundary
- **Layer A (Open-Source MIT Code + CC BY-NC 4.0 Data/Logs, 100% included here):** Strict hard-budget ARVB conditioning harnesses (`layer_a_scripts/eval_open_retriever_plugin.js`, `layer_a_scripts/eval_open_dense_plugin.js`, `layer_a_scripts/run_turn_level_dense_baseline.js`, `layer_a_scripts/compress_lme_llmlingua2*.py`, `layer_a_scripts/run_prospective_personamem_v2_dense.js`), exploratory formatting module (`presentation.js`), offline self-test (`toy_verify_presentation.js`), Matplotlib figure generator (`layer_a_scripts/build_r1_paper_figures_mpl.py`), frozen split manifest (`disjoint_split_seed20261202.json`), compiled manuscript PDF (`manuscript/Kept_R1_Technical_Paper.pdf`), Overleaf LaTeX sources (`manuscript/main_v2.tex`, `manuscript/references_v2.bib`), master exact-DP ledger (`audit_metrics/pvalue_ledger_v31.json`), and full per-item JSONL predictions across LongMemEval\_S, LoCoMo, PersonaMem-v2 (prospective unseen), and CodeMemo SE logs (prospective unseen).
- **Layer B (Closed-Core Single-Deployment Desktop Case Study — Kept):** Audited via archived per-item graded JSONL predictions, `UsageLedger` totals, and 510-store write-path audit JSONs with logged provenance metadata (`git commit 163c5b7`, timestamp `2026-12-02 12:13:53 +0800`, 16-file bundle `SHA-256 = 83b8d9beafdd5daed64c7ddf650c2385c81ef8f28cffb97c2969886266331eed` recorded in `run_summary.json`). Proprietary storage/index source files are excluded by automated export guard.

## Quick Offline Verification (Zero API Keys Required)
```bash
node toy_verify_presentation.js
node layer_a_scripts/eval_open_retriever_plugin.js --self-test
node layer_a_scripts/run_prospective_personamem_v2_dense.js --dry-run
python3 preregistration/compute_dual_human_kappa.py --self-test
```
Every file in this release (except `MANIFEST_SHA256.json` itself) is LF-normalized and SHA-256 indexed in `MANIFEST_SHA256.json`.
