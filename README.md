# Role-Aware Post-Retrieval Budgeting for Asymmetric Dialogue Logs (`v2.5`)

**Author:** Guangjin Zhang (`yxue96753@gmail.com`)  
**Preprint PDF (Native TeX Live `pdflatex + bibtex`, 26 pp.):** [`r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf`](./r1_v2_release/manuscript/Kept_R1_Technical_Paper.pdf) | **LaTeX Source:** [`main_v2.tex`](./main_v2.tex) & [`references_v2.bib`](./references_v2.bib) | **Master 44-Test P-Value Ledger:** [`pvalue_ledger_v25.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v25.json) | **Editable Fig. 1 (`draw.io`):** [`F1_architecture_boundary.drawio`](./r1_v2_release/manuscript/figures_v2/F1_architecture_boundary.drawio)  
**Pinned Git Tag Tree:** https://github.com/YanXue54/kept-eval/tree/v2.5  
**Licensing:** Layer A source code is **source-available** under [PolyForm Noncommercial 1.0.0](./LICENSE); datasets, logs, figures, and manuscripts are licensed under [CC BY-NC 4.0](./LICENSE) (non-commercial research and reproduction only).

---

## Reproducibility Map & Prior-Report Overlap Disclosure

1. **Prior Informal Report Overlap Disclosure:** All `2,486` retrospective questions (`500` LongMemEval\_S + `1,986` LoCoMo), their gold answers, legacy `Kept 4.0` scores (`85.60%` / `83.28%`), and `4,972` per-item outputs were publicly released in our earlier non-peer-reviewed technical report ([`Kept_4.0_Technical_Paper.pdf`](./Kept_4.0_Technical_Paper.pdf), [`predictions/`](./predictions/), [`results/`](./results/)) prior to constructing the disjoint split (`D_dev = 200`, `D_test = 2,286`). All LongMemEval\_S and LoCoMo measurements are therefore treated strictly as **retrospective within-sample replication**; out-of-sample generalization rests solely on two unseen external benchmarks (`PersonaMem-v2` and `CodeMemo`) acquired after locking ARVB. Because those external evaluations were added post-lock rather than pre-registered, pooled Holm correction across the `44` primary and comparative tests in Tables 5–7 (`m = 44`) serves as our primary inferential guard, with unadjusted sensitivity and subgroup checks logged separately under `exploratory_diagnostics` in [`pvalue_ledger_v25.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v25.json).
2. **Layer A — Source-Available Portable Budgeting & Harnesses (Tables 3, 5, 6, A3, A9):**
   - [`r1_v2_release/layer_a_scripts/`](./r1_v2_release/layer_a_scripts/) contains portable harnesses (relative paths, environment-variable API keys `DEEPSEEK_API_KEY` / `SILICONFLOW_API_KEY`, zero local absolute paths, zero proprietary imports) reproducing standalone BM25, session-level Dense `BAAI/bge-m3`, turn-level Dense `BAAI/bge-m3` (`44,089` turns), `LLMLingua-2` (default and header-preserved structured), and prospective `PersonaMem-v2` Dense `3×3` multi-budget (`B ∈ {1200, 3600, 8000}`) evaluations, including a zero-cost `--dry-run` mode.
   - [`r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/`](./r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/) includes `prospective_200_manifest.json` (all 200 CSV row indices, persona IDs, exact A/B/C/D option permutations, query SHA-256 digests, and pinned HF commit `ed956dea41521fc4499acbc63f966e0fd3c053ba`) plus `reconstruct_personamem_v2_200.py` to deterministically reconstruct the exact 200 questions and chat histories from Hugging Face.
   - [`editions/`](./editions/) provides a standalone dependency-free Layer A local memory engine (`JSONL` persistence + bilingual BM25 + optional `BAAI/bge-m3`/Ollama dense session retrieval + ARVB).
3. **Layer B — Closed-Core Single-Deployment Desktop Case Study (Tables 2, 7, 8, A1, A4–A6):**
   - The commercial `Kept` desktop storage/index core and multi-step controller (`git commit 163c5b7`, bundle `SHA-256 = 83b8d9beafdd5daed64c7ddf650c2385c81ef8f28cffb97c2969886266331eed`) are **not** included in this repository.
   - Reviewers can audit and re-grade every Layer B output via archived per-item `graded.jsonl` predictions, `UsageLedger` files, [`pvalue_ledger_v25.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v25.json), and LF-normalized cryptographic checksums in [`r1_v2_release/MANIFEST_SHA256.json`](./r1_v2_release/MANIFEST_SHA256.json).

---

## Summary of Main Findings & Evidence Grades (`v2.5`)

| Evidence Tier | Benchmark & Setup | Primary Observed Outcome | Artifact Location |
| --- | --- | --- | --- |
| **Prospective Out-of-Sample (Layer A, non-preregistered)** | `PersonaMem-v2` 32k Dense `BAAI/bge-m3` (`n = 200` independent personas, exact 4-way MCQ, 0 LLM judge, **`3×3` budget × repeat grid**) | **Directional `9/9` over Raw; `B = 3,600` clears pooled guard:** At `B = 3,600`, 3-run `DeepSeek-Flash` rises **`41.17% ± 0.29% → 48.83% ± 1.76%`** (**`+7.67` pt**, 95% CI `[+3.33, +12.00]`, exact DP sign-flip **`p = 0.00066`** [200k MC `0.00068`], Holm `p = 0.0068`, **pooled `m = 44` `p_pool44 = 0.0231`** [`T6-01`]; Maj-2/3 `+5.50` pt, `p = 0.061`). Incremental lift over `Sym. Q-Window` (`45.33%`) is directional overall (**`+3.50` pt**, `95% CI [-1.00, +8.00]`, `p = 0.148`; exploratory gate-active `144`-item subset `+7.87` pt, `p = 0.0055`, offset by `55` `IsAsstRecall` false triggers). `B = 1,200` (`+6.67` pt, pooled `p = 0.169`) and `B = 8,000` (`+4.50` pt, pooled `p = 0.756`) are directional. Joint-valid completion sensitivity (excluding `max_tokens = 2048` empty outputs): `ARVB - Raw = +8.02` pt, `ARVB - Sym = +2.73` pt. No detected gain under BM25 (`p = 0.608`) or same-backend thinking-disabled decoding (`-0.50` pt, `p = 1.00`) | [`prospective_personamem_v2_dense_200/`](./r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/) (`_run2`, `_run3`, `_b1200{,_run2,_run3}`, `_b8000{,_run2,_run3}`, `_nonreasoning_200`) |
| **Prospective Policy-Bypass Check (Layer A)** | `CodeMemo` Claude Code SE Logs (`n = 153` across `3` repos in commit `ff2f5600`, `66` sessions) | **Deterministic gate-bypass policy check (no positive accuracy claim):** locked skew gate stays inactive `0/153` (`153/153` byte-identical to Raw `62.75%`); forcing ARVB yields non-significant directional drops on reverse-skew repos (`-1.89` / `-4.00` pt, `p ≥ 0.727`) and `+8.0` pt on `project_01` (`p = 0.219` n.s.) | [`prospective_codememo_se_153/`](./r1_v2_release/open_benchmarks/prospective_codememo_se_153/) |
| **Retrospective Within-Sample (Layer A)** | LongMemEval\_S Dense `BAAI/bge-m3` (`DeepSeek-Flash`, `n = 400`) + `LLMLingua-2` + Turn-Level Dense | `Full ARVB` & `F3 (role-only, α=1.15)` **`83.25%`** (`2.53 ms` CPU budgeting stage; proxy `cl100k_base` mean `3,053` BPE, `0.50%` overflow tail), beating header-preserved `LLMLingua-2` (`75.50%`, `6.63 s` CPU / `480 ms` RTX 5070 Ti GPU stage latency, Holm `p = 0.0015`, pooled `p = 0.0042`) and `Sym. Q-Window` (`76.17% ± 1.13%`, Run 1 Holm `p = 0.0060`, Maj-2/3 Holm `p = 0.0444`, exploratory 3-run sign-flip `p = 0.00011`); trails Turn-Level Dense (`84.75%`, `44,089` turns / `~11×` candidate-pool granularity) by `-1.50` pt (`95% CI [-4.50, +1.50]`, Holm `p = 1.00`, TOST `±3.0` `p = 0.171` n.s., `±5.0` `p = 0.013`) | [`open_dense_bge_m3_llmlingua2/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_llmlingua2/), [`open_turn_dense_bge_m3_test_lme/`](./r1_v2_release/open_benchmarks/open_turn_dense_bge_m3_test_lme/) |
| **Retrospective Within-Sample (Layer A)** | LongMemEval\_S Dense (`GLM-4.5-Air`, `n = 400`) & Okapi BM25 (`DeepSeek-Flash`, `n = 400`) | `GLM-4.5-Air`: Raw `58.00%` → `+ARVB` **`75.00%`** (`+17.00` pt, Holm `p = 2.5e-10`; scaffolds `+0.75` pt, `p = 0.807`). BM25: Raw `77.00%` → `+ARVB` **`81.50%`** (`+4.50` pt, Holm `p = 0.0231` [`T5-01`]) | [`open_dense_bge_m3_glm45_test_lme/`](./r1_v2_release/open_benchmarks/open_dense_bge_m3_glm45_test_lme/) |
| **Retrospective Case Study (Layer B)** | `Kept` Desktop Engine (`v2.0`, `SHA 83b8d9be`; LME `400` / `391` audit-named, LoCoMo `1,886` / `k = 10` convs, **3-configuration sequential comparison**) | Same-SHA Regime 2 ablations (`n = 100`): no detected lift for ARVB or scaffolds `P1–P5` (`p ≥ 0.250`). LME `R1 → R1+`: `+5.83` pt 3-run mean (exact sign-flip `p = 0.000115`) and `+6.25` pt Maj-2/3 (`+33/-8`, exact `p = 0.000112`, Holm `0.00090`, pooled `0.0042`; `n = 391` `D_test^audit_named`: `90.54% ± 0.44%`). LoCoMo 3-config sequential comparison (`R1` / `R1-Wide` / `R1+`, missing `(900, ≤3)` cell): widening at 0 steps drives multi-hop (`+8.35` pt macro, `p = 0.0039`, `1.88×` input tokens); adding ≤3 steps at `6,000` tok drives single-hop (`+2.89` pt macro, `p = 0.0273`, `11.1×` total input tokens); Cat 5 abstention drops `-4.23` macro pt (`8/10` convs, within-family Holm `p = 0.0312`; descriptive micro `-8 / -8`, macro `-1.94 / -2.30`, `p = 0.086 / 0.078`) | [`r1_v2_release/runs/test_v2_r1_6000_0step_locomo/`](./r1_v2_release/runs/test_v2_r1_6000_0step_locomo/), [`r1_v2_release/audit_metrics/pvalue_ledger_v25.json`](./r1_v2_release/audit_metrics/pvalue_ledger_v25.json) |

---

## Offline Verification Commands (Zero API Keys Required)

```bash
# 1. Verify Layer A budgeting, standalone open-retriever self-tests, and PersonaMem-v2 dry-run
cd r1_v2_release
node toy_verify_presentation.js
node layer_a_scripts/eval_open_retriever_plugin.js --self-test
node layer_a_scripts/run_prospective_personamem_v2_dense.js --dry-run

# 2. Verify standalone Layer A local memory engine (12 offline checks)
cd ..
node editions/test_editions.js

# 3. Verify LF-normalized SHA-256 checksums across all 275 release artifacts
python3 -c "import json,hashlib,pathlib; m=json.loads(open('r1_v2_release/MANIFEST_SHA256.json').read()); bad=[f['path'] for f in m['files'] if hashlib.sha256((pathlib.Path('r1_v2_release')/f['path']).read_bytes()).hexdigest()!=f['sha256']]; print('VERIFIED:', len(m['files']), 'MISMATCH:', len(bad)); assert not bad"
```

### Reconstructing and Re-Running `PersonaMem-v2` Dense (Optional Paid API Step)

```bash
# Step 1: Reconstruct the exact 200 MCQ items (SHA-256 verified) & download chats from pinned HF commit ed956dea41521fc4499acbc63f966e0fd3c053ba
python3 r1_v2_release/open_benchmarks/prospective_personamem_v2_dense_200/reconstruct_personamem_v2_200.py

# Step 2: Free dry-run packing check (0 API calls)
node r1_v2_release/layer_a_scripts/run_prospective_personamem_v2_dense.js --dry-run

# Step 3: Live evaluation (requires user-provided API keys in environment variables)
DEEPSEEK_API_KEY=... SILICONFLOW_API_KEY=... node r1_v2_release/layer_a_scripts/run_prospective_personamem_v2_dense.js --budget 3600
```

---

## Repository Structure

```text
kept-eval/
├── .gitattributes                        # Enforces LF line endings for reproducible cross-OS SHA-256 hashes
├── LICENSE                               # PolyForm-NC 1.0.0 (source-available code) + CC BY-NC 4.0 (data/docs)
├── README.md                             # Academic replication & audit overview (this file)
├── VERIFY.md                             # Legacy Kept 2.5/4.0 LongMemEval re-scoring commands
├── docs/USER_GUIDE_ZH.md                 # Chinese personal-user guide for Layer A editions
├── editions/                             # Standalone Layer A local memory engine (PolyForm-NC 1.0.0)
├── r1_v2_release/                        # LF SHA-256-indexed release bundle (MANIFEST_SHA256.json)
│   ├── manuscript/                       # Native pdflatex PDF, main_v2.tex, references_v2.bib, Overleaf ZIP, figures_v2/
│   ├── layer_a_scripts/                  # Portable BM25, Dense BGE-M3, LLMLingua-2 & PersonaMem-v2 harnesses
│   ├── open_benchmarks/                  # Per-item JSONL logs, PersonaMem-v2 200-item manifest & downloader
│   ├── d_test_runs/ & runs/              # Per-item Layer B audit JSONLs & UsageLedgers
│   └── audit_metrics/ & preregistration/ # Master 44-test pvalue_ledger_v25.json, splits, and protocol docs
├── Kept_4.0_Technical_Paper.pdf          # Prior informal technical report (preserved untouched)
├── predictions/ & results/               # 4,972 legacy Kept 2.5/4.0 outputs (preserved untouched)
└── preregistration_r1_v1/                # Original timestamped v1.0 pre-registration snapshot
```

For personal non-commercial usage instructions in Chinese (`ARVB-Lite` / `ARVB-Max`), see [`docs/USER_GUIDE_ZH.md`](./docs/USER_GUIDE_ZH.md).
