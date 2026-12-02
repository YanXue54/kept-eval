# Kept Evaluation & Layer A Replication Package (v2.1-preprint)

> **License Notice (Non-Commercial Only / 仅限学术与非商业用途):** All Layer A source code, evaluation scripts, figures, and verification artifacts in this release are licensed under **PolyForm Noncommercial 1.0.0 (source code) / CC BY-NC 4.0 (data & docs) (Attribution-NonCommercial 4.0 International)**. Academic research, peer review, and independent reproduction are welcomed with attribution; **any commercial use, paid service integration, or commercial redistribution is strictly prohibited without written authorization from the author** (see [LICENSE](./LICENSE)).

Replication artifacts for *"Role-Aware Post-Retrieval Budgeting for Asymmetric Dialogue Logs"* (Guangjin Zhang, 2026).

## Layer A vs. Layer B Boundary
- **Layer A (Source-Available, PolyForm Noncommercial 1.0.0 (source code) / CC BY-NC 4.0 (data & docs) Non-Commercial, 100% included here):** Strict hard-budget ARVB conditioning harnesses (`layer_a_scripts/eval_open_retriever_plugin.js`, `layer_a_scripts/eval_open_dense_plugin.js`), exploratory formatting module (`presentation.js`), offline self-test (`toy_verify_presentation.js`), figure/LaTeX compilers, frozen split manifest (`disjoint_split_seed20261202.json`), compiled manuscript PDF (`manuscript/Kept_R1_Technical_Paper.pdf`), Overleaf LaTeX sources (`manuscript/main_v2.tex`, `references_v2.bib`), and full per-item JSONL predictions across LongMemEval_S, LoCoMo, PersonaMem-v2 (prospective unseen), and CodeMemo SE logs (prospective unseen).
- **Layer B (Closed-Core Industrial Case — Kept Desktop Engine):** Evaluated as an auditable, falsifiable industrial case under pinned binary hash `83b8d9beafdd5daed64c7ddf650c2385c81ef8f28cffb97c2969886266331eed` (git commit `163c5b7`). Full per-item graded predictions, `UsageLedger` totals, and 510-store write-path audit JSONs are archived here; proprietary storage/index source files are excluded by automated export guard.

## Quick Verification
```bash
node toy_verify_presentation.js
node layer_a_scripts/eval_open_retriever_plugin.js --self-test
```
Every file in this release (except `MANIFEST_SHA256.json` itself) is SHA-256 indexed in `MANIFEST_SHA256.json`.
