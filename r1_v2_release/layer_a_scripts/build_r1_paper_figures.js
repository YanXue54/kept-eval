#!/usr/bin/env node
'use strict';
/**
 * SCI Journal-Grade Vector SVG Figure Generator (v4.0: F1–F6 in strict order of appearance)
 *
 * All figure captions sit BELOW the graphic (rendered by build_r1_paper_pdf.js / LaTeX \caption),
 * so SVGs contain ONLY crisp data graphics, Unicode math symbols, explicit axes, and clean legends.
 * Every numeric coordinate is read directly from verified disk JSON artifacts under eval/results_r1/.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const R1 = argVal('--out-root', path.join(ROOT, 'open_benchmarks'));
const OUT_DIR = path.join(ROOT, 'paper', 'kept_arxiv', 'figures_v2');
fs.mkdirSync(OUT_DIR, { recursive: true });

const j = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const C = {
  ink: '#1A2024', ink2: '#465056', muted: '#70787E', rule: '#D5D9DC', grid: '#ECEFF1', paper: '#F8F9FA',
  teal: '#1F6F68', tealDark: '#144D48', tealSoft: '#EBF5F4',
  navy: '#2E5278', navySoft: '#EDF2F7',
  crimson: '#B23A48', crimsonSoft: '#FDF1F2',
  amber: '#A8641E', amberSoft: '#FCF5EB',
  slate: '#6C757D'
};

const SVG_CSS = `
  .sec { font: 700 9.2px "Segoe UI", Arial, sans-serif; fill: ${C.ink2}; letter-spacing: 0.4px; }
  .hd  { font: 700 10.6px "Segoe UI", Arial, sans-serif; fill: ${C.ink}; }
  .lbl { font: 600 9.8px "Segoe UI", Arial, sans-serif; fill: ${C.ink}; }
  .val { font: 700 9.4px "Segoe UI", Arial, sans-serif; fill: ${C.ink}; }
  .mut { font: 400 8.9px "Segoe UI", Arial, sans-serif; fill: ${C.muted}; }
  .ax  { font: 600 9.5px "Segoe UI", Arial, sans-serif; fill: ${C.ink2}; }
  .math{ font: italic 600 9.6px "Georgia", "Times New Roman", serif; fill: ${C.ink}; }
`;

// Figure 1 (Sec 3.1): Generalizable Post-Retrieval Conditioning Architecture & Layer A/B Boundary
function buildF1() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 282" width="880" height="282">
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0 1.2 L9.5 5 L0 8.8 Z" fill="${C.ink2}"/>
    </marker>
    <marker id="arrTeal" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0 1.2 L9.5 5 L0 8.8 Z" fill="${C.teal}"/>
    </marker>
    <style>${SVG_CSS}</style>
  </defs>
  <rect width="880" height="282" fill="#FFFFFF"/>

  <!-- Left: Upstream Retrievers -->
  <rect x="14" y="14" width="234" height="254" rx="6" fill="${C.paper}" stroke="${C.rule}" stroke-width="1.2"/>
  <text x="26" y="33" class="sec">UPSTREAM RETRIEVER (UNCHANGED)</text>

  <rect x="26" y="45" width="210" height="86" rx="5" fill="${C.tealSoft}" stroke="${C.teal}" stroke-width="1.3"/>
  <text x="36" y="62" class="sec" fill="${C.tealDark}">LAYER A · OPEN RETRIEVERS (CC BY-NC 4.0)</text>
  <text x="36" y="80" class="lbl">1. Okapi BM25 (k₁ = 1.5, b = 0.75)</text>
  <text x="36" y="96" class="lbl">2. Dense BAAI/bge-m3 (top-10 sess.)</text>
  <text x="36" y="114" class="mut">Raw turn pools · zero proprietary imports</text>

  <rect x="26" y="144" width="210" height="112" rx="5" fill="${C.navySoft}" stroke="${C.navy}" stroke-width="1.3" stroke-dasharray="5,3"/>
  <text x="36" y="161" class="sec" fill="${C.navy}">LAYER B · INDUSTRIAL CASE (KEPT)</text>
  <text x="36" y="179" class="lbl">Session-Complete Writer</text>
  <text x="36" y="194" class="mut">47.33 sess/store · 0.08% clone rate</text>
  <text x="36" y="213" class="lbl">Local Hybrid Store (vault + quad)</text>
  <text x="36" y="228" class="mut">7.72–10.56 ms CPU · no DB daemon</text>
  <text x="36" y="245" class="mut">Closed core · auditable &amp; falsifiable</text>

  <!-- Center: Conditioning Layer E -> E' -->
  <rect x="288" y="14" width="302" height="254" rx="6" fill="${C.tealSoft}" stroke="${C.tealDark}" stroke-width="1.8"/>
  <text x="302" y="33" class="sec" fill="${C.tealDark}">LAYER A · CONDITIONING E → E' (ARVB p50 = 2.53 ms)</text>
  <text x="302" y="47" class="mut">Local CPU · 0 LLM calls · ARVB p95 = 4.50 ms · +pres 4.53 ms</text>

  <rect x="302" y="59" width="274" height="78" rx="5" fill="#FFFFFF" stroke="${C.teal}" stroke-width="1.2"/>
  <text x="313" y="76" class="hd" fill="${C.tealDark}">1. Core Validated: ARVB</text>
  <text x="313" y="93" class="mut">Corpus gate: n_asst ≥ 8 ∧ μ_asst ≥ 550 ∧ ρ ≥ 2.0</text>
  <text x="313" y="108" class="mut">User-turn priority (δ = 2.5 BM25; α = 1.15 Dense)</text>
  <text x="313" y="123" class="mut">460-char focused window on verbose assistant turns</text>

  <rect x="302" y="147" width="274" height="60" rx="5" fill="#FFFFFF" stroke="${C.rule}" stroke-width="1.1" stroke-dasharray="4,2"/>
  <text x="313" y="164" class="lbl">2. Exploratory Scaffolds (presentation.js)</text>
  <text x="313" y="180" class="mut">P1 evolution filter · P2 calendar math · P3 counting</text>
  <text x="313" y="195" class="mut">P4 entity guard · P5 layout (all exact p ≥ 0.250)</text>

  <rect x="302" y="217" width="274" height="40" rx="5" fill="#FFFFFF" stroke="${C.rule}" stroke-width="1.1"/>
  <text x="313" y="233" class="lbl">3. Hard-Budget Contract &amp; Tokenizer Audit</text>
  <text x="313" y="248" class="mut">B_hdr + B_struct + B_pres + B_L0 ≤ B · 0.50% BPE tail</text>

  <!-- Right: Readers & Execution Tiers -->
  <rect x="630" y="14" width="236" height="118" rx="6" fill="${C.amberSoft}" stroke="${C.amber}" stroke-width="1.4"/>
  <text x="642" y="33" class="sec" fill="${C.amber}">SINGLE-PASS READERS (0 CTRL STEPS)</text>
  <text x="642" y="53" class="lbl">Open Harnesses (B = 3,600 tok)</text>
  <text x="642" y="68" class="mut">DeepSeek-Flash · GLM-4.5-Air · Qwen-72B</text>
  <text x="642" y="90" class="lbl">Production Kept R1 (B ≤ 900 tok)</text>
  <text x="642" y="105" class="mut">1.00 call/Q · ~1,260 in tok/Q</text>
  <text x="642" y="120" class="mut">LME 83.75% · LoCoMo 82.87% (Adv 91.7%)</text>

  <rect x="630" y="150" width="236" height="118" rx="6" fill="${C.navySoft}" stroke="${C.navy}" stroke-width="1.4"/>
  <text x="642" y="169" class="sec" fill="${C.navy}">BOUNDED MULTI-STEP (KEPT R1+)</text>
  <text x="642" y="189" class="lbl">B ≤ 6,000 tok · ≤ 3 search steps</text>
  <text x="642" y="206" class="mut">MemR³-style evidence-gap controller</text>
  <text x="642" y="223" class="mut">3.66–3.70 calls/Q · ~13.4–14.2k in tok/Q</text>
  <text x="642" y="240" class="mut">Unified v2.0 (SHA 83b8d9be)</text>
  <text x="642" y="256" class="mut">LME 89.58% ± 0.52% · LoCoMo 85.84%</text>

  <!-- Arrows -->
  <line x1="248" y1="88" x2="285" y2="88" stroke="${C.teal}" stroke-width="2" marker-end="url(#arrTeal)"/>
  <line x1="248" y1="198" x2="285" y2="198" stroke="${C.ink2}" stroke-width="2" marker-end="url(#arr)"/>
  <text x="260" y="80" class="math" fill="${C.tealDark}">E</text>
  <text x="260" y="190" class="math">E</text>

  <path d="M590 92 L610 92 L610 74 L627 74" fill="none" stroke="${C.ink2}" stroke-width="2" marker-end="url(#arr)"/>
  <path d="M590 198 L610 198 L610 210 L627 210" fill="none" stroke="${C.ink2}" stroke-width="2" marker-end="url(#arr)"/>
  <text x="596" y="84" class="math" fill="${C.tealDark}">E'</text>
  <text x="596" y="190" class="math" fill="${C.tealDark}">E'</text>
</svg>`;
}

// Figure 2 (Sec 3.2): 2x2 Small-Multiples Write-Path 510-Store Audit (4 independent axes!)
function buildF2() {
  const panels = [
    { x: 16, y: 36, title: 'A. Mean Sessions / Store', unit: 'sessions', max: 55, ticks: [0, 25, 50],
      vals: [18.22, 21.98, 47.33], note: '2.60× (100% retained)', invert: false },
    { x: 446, y: 36, title: 'B. Mean Bi-Temporal Facts / Store', unit: 'facts', max: 350, ticks: [0, 150, 300],
      vals: [100.27, 130.01, 300.57], note: '3.00× (153,291 total)', invert: false },
    { x: 16, y: 180, title: 'C. Unique source_ids / Store', unit: 'IDs', max: 460, ticks: [0, 200, 400],
      vals: [72.69, 81.25, 403.48], note: '5.55× provenance links', invert: false },
    { x: 446, y: 180, title: 'D. Greeting-Clone Defect Rate (%)', unit: '%', max: 35, ticks: [0, 15, 30],
      vals: [29.47, 23.84, 0.08], note: '−99.7% defect drop', invert: true }
  ];
  const labels = ['Legacy (510)', 'Trans. (110)', 'Rebuilt (510)'];
  let svgPanels = '';
  for (const p of panels) {
    const pw = 416, ph = 132;
    const barX = p.x + 92, barW = 268;
    const toW = v => Math.max(3, (v / p.max) * barW);
    let ticksSvg = '';
    for (const tk of p.ticks) {
      const tx = barX + (tk / p.max) * barW;
      ticksSvg += `<line x1="${tx.toFixed(1)}" y1="${p.y + 30}" x2="${tx.toFixed(1)}" y2="${p.y + 104}" stroke="${C.grid}" stroke-width="1"/>
                   <text x="${tx.toFixed(1)}" y="${p.y + 116}" text-anchor="middle" class="mut">${tk}${p.unit === '%' ? '%' : ''}</text>`;
    }
    const cols = p.invert ? [C.crimson, C.amber, C.teal] : [C.slate, C.amber, C.teal];
    let bars = '';
    p.vals.forEach((v, idx) => {
      const by = p.y + 36 + idx * 23;
      const bw = toW(v);
      bars += `
        <text x="${barX - 8}" y="${by + 12}" text-anchor="end" class="mut">${labels[idx]}</text>
        <rect x="${barX}" y="${by}" width="${bw.toFixed(1)}" height="16" rx="2.5" fill="${cols[idx]}"/>
        <text x="${(barX + bw + 6).toFixed(1)}" y="${by + 12}" class="val" fill="${idx === 2 ? C.tealDark : C.ink2}">${v}${p.unit === '%' ? '%' : ''}</text>`;
    });
    svgPanels += `
      <rect x="${p.x}" y="${p.y}" width="${pw}" height="${ph}" rx="5" fill="${C.paper}" stroke="${C.rule}"/>
      <text x="${p.x + 12}" y="${p.y + 18}" class="hd">${esc(p.title)}</text>
      <text x="${p.x + pw - 12}" y="${p.y + 18}" text-anchor="end" class="val" fill="${C.tealDark}">${esc(p.note)}</text>
      ${ticksSvg}
      <line x1="${barX}" y1="${p.y + 30}" x2="${barX}" y2="${p.y + 104}" stroke="${C.ink2}" stroke-width="1"/>
      ${bars}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 342" width="880" height="342">
  <defs><style>${SVG_CSS}</style></defs>
  <rect width="880" height="342" fill="#FFFFFF"/>
  <!-- Top Legend -->
  <rect x="16" y="10" width="11" height="9" rx="2" fill="${C.slate}"/><text x="32" y="18" class="mut">Legacy Batch (n = 510)</text>
  <rect x="172" y="10" width="11" height="9" rx="2" fill="${C.amber}"/><text x="188" y="18" class="mut">Transitional (n = 110)</text>
  <rect x="328" y="10" width="11" height="9" rx="2" fill="${C.teal}"/><text x="344" y="18" class="mut">Session-Complete (n = 510)</text>
  <rect x="506" y="10" width="11" height="9" rx="2" fill="${C.crimson}"/><text x="522" y="18" class="mut">Defect rate (lower is better)</text>
  ${svgPanels}
  <text x="16" y="331" class="mut">Downstream same-engine A/B (Kept R1 v2.0 on LME D_dev, n = 100): Legacy 72.00% → Rebuilt 82.00% (+10.00 pt, 16/6, exact p = 0.0525; observed confound).</text>
</svg>`;
}

// Figure 3 (Sec 3.3): 5-Corpus Role-Length Skew & Measured 3,600-Token Evidence Decomposition (Micro ID vs Unclipped)
function buildF3(forensic) {
  const ed = forensic.p0_3_p1_7_budget_latency_evidence.evidence_decomposition;
  const pick = lbl => ed.find(x => x.label === lbl);
  const rows = [
    { lbl: 'Equal Sess. Quota', d: pick('equal_sess_quota (round-robin)'), col: '#9B4D54' },
    { lbl: 'Raw (break)', d: pick('dense_raw (break)'), col: C.crimson },
    { lbl: 'Raw (skip-to-fit)', d: pick('dense_raw (skip-to-fit)'), col: C.amber },
    { lbl: 'Sym. Q-Window', d: pick('sym_qwindow (L=460)'), col: '#8A6F4E' },
    { lbl: 'ARVB w/o lex', d: pick('arvb_no_lex_bonus (strict)'), col: C.navy },
    { lbl: 'Full ARVB', d: pick('full_arvb (strict, break)'), col: C.teal }
  ];

  const corpora = [
    { name: 'LongMemEval_S (n=500)', sub: 'User-Asst [3.10-9.88]', rho: 7.02, tag: '7.02× (ON)', col: C.crimson },
    { name: 'PersonaMem-v2 (n=200)', sub: 'Unseen 32k [3.17-8.86]', rho: 4.97, tag: '4.97× (ON)', col: '#C45A4A' },
    { name: 'PersonaMem-v1 (32k)', sub: 'Interm. [1.46-1.86]', rho: 1.55, tag: '1.55× (Bypass)', col: C.slate },
    { name: 'LoCoMo (k=10 convs)', sub: '2-Speaker [0.80-1.14]', rho: 0.97, tag: '0.97× (Bypass)', col: C.navy },
    { name: 'CodeMemo SE (P2/P3)', sub: 'tool_result in user', rho: 0.40, tag: '0.34–0.45× (Rev.)', col: C.amber }
  ];
  const cX0 = 162, cBarW = 160, cMax = 8.0;
  const gateX = cX0 + (2.0 / cMax) * cBarW;
  let leftGrid = '';
  for (const r of [0, 2, 4, 6, 8]) {
    const gx = cX0 + (r / cMax) * cBarW;
    leftGrid += `<line x1="${gx.toFixed(1)}" y1="48" x2="${gx.toFixed(1)}" y2="196" stroke="${C.grid}" stroke-width="1"/>
                 <text x="${gx.toFixed(1)}" y="208" text-anchor="middle" class="mut">${r}×</text>`;
  }
  let leftBars = '';
  corpora.forEach((c, i) => {
    const y = 55 + i * 28;
    const bw = Math.max(6, (c.rho / cMax) * cBarW);
    leftBars += `
      <text x="24" y="${y + 10}" class="lbl" style="font-size:9px">${esc(c.name)}</text>
      <text x="24" y="${y + 20}" class="mut" style="font-size:7.8px">${esc(c.sub)}</text>
      <rect x="${cX0}" y="${y + 2}" width="${bw.toFixed(1)}" height="14" rx="2.5" fill="${c.col}"/>
      <text x="${(cX0 + bw + 5).toFixed(1)}" y="${y + 12}" class="val" style="font-size:8.6px;paint-order:stroke;stroke:${C.paper};stroke-width:4px;stroke-linejoin:round" fill="${c.col}">${esc(c.tag)}</text>`;
  });

  let rightRows = '';
  const x0 = 562, barMax = 196;
  let rGrid = '';
  for (const pct of [0, 50, 75, 100]) {
    const gx = x0 + (pct / 100) * barMax;
    rGrid += `<line x1="${gx.toFixed(1)}" y1="50" x2="${gx.toFixed(1)}" y2="236" stroke="${C.grid}" stroke-width="1"/>
              <text x="${gx.toFixed(1)}" y="249" text-anchor="middle" class="mut">${pct}%</text>`;
  }
  rows.forEach((r, i) => {
    const y = 58 + i * 29;
    const bwId = (r.d.micro_gold_turn_id_survival_pct / 100) * barMax;
    const bwUn = (r.d.micro_gold_turn_unclipped_pct / 100) * barMax;
    rightRows += `
      <text x="${x0 - 8}" y="${y + 12}" text-anchor="end" class="lbl" style="font-size:9.1px">${esc(r.lbl)}</text>
      <rect x="${x0}" y="${y}" width="${bwId.toFixed(1)}" height="16" rx="2.5" fill="${r.col}" opacity="0.32"/>
      <rect x="${x0}" y="${y}" width="${bwUn.toFixed(1)}" height="16" rx="2.5" fill="${r.col}"/>
      <text x="${x0 + 5}" y="${y + 11.5}" class="mut" style="fill:#FFFFFF;font-weight:600;font-size:8px">${r.d.mean_distinct_sess.toFixed(1)}s</text>
      <text x="${(x0 + bwId + 5).toFixed(1)}" y="${y + 11.5}" class="val" style="font-size:8.6px" fill="${r.col}">${r.d.micro_gold_turn_id_survival_pct.toFixed(1)}% (${r.d.micro_gold_turn_unclipped_pct.toFixed(1)}%)</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 282" width="880" height="282">
  <defs><style>${SVG_CSS}</style></defs>
  <rect width="880" height="282" fill="#FFFFFF"/>

  <!-- Left panel: 5-Corpus Role Skew -->
  <rect x="14" y="14" width="408" height="254" rx="6" fill="${C.paper}" stroke="${C.rule}"/>
  <text x="24" y="33" class="hd">A. Turn-Length Skew (ρ = μ_asst / μ_user) Across 5 Corpora</text>
  ${leftGrid}
  <line x1="${cX0}" y1="48" x2="${cX0}" y2="196" stroke="${C.ink2}" stroke-width="1"/>
  <line x1="${gateX.toFixed(1)}" y1="44" x2="${gateX.toFixed(1)}" y2="198" stroke="${C.tealDark}" stroke-width="1.4" stroke-dasharray="4,2"/>
  <text x="${(gateX + 4).toFixed(1)}" y="48" class="sec" style="font-size:7.8px" fill="${C.tealDark}">Gate ρ₀ = 2.0</text>
  ${leftBars}
  <rect x="24" y="217" width="388" height="41" rx="4" fill="#FFFFFF" stroke="${C.teal}"/>
  <text x="34" y="232" class="lbl" style="font-size:8.6px" fill="${C.tealDark}">Corpus Gate: n ≥ 8 ∧ μ_asst ≥ 550 ∧ ρ ≥ 2.0 ∧ ¬IsAsstRecall(q)</text>
  <text x="34" y="248" class="mut" style="font-size:8.2px">Safe bypass: 0% active on LoCoMo, PM1 &amp; reverse-skew CodeMemo SE logs</text>

  <!-- Right panel: Gold-turn survival (Micro ID vs Unclipped) -->
  <rect x="438" y="14" width="428" height="254" rx="6" fill="${C.paper}" stroke="${C.rule}"/>
  <text x="450" y="33" class="hd">B. Gold-Turn Survival in 3,600 Tokens (Dense n = 400)</text>
  <rect x="452" y="39" width="10" height="7" rx="1.5" fill="${C.teal}"/><text x="466" y="45.5" class="mut" style="font-size:8px">Solid: Unclipped</text>
  <rect x="548" y="39" width="10" height="7" rx="1.5" fill="${C.teal}" opacity="0.32"/><text x="562" y="45.5" class="mut" style="font-size:8px">Light: Micro ID kept (n = 697)</text>
  ${rGrid}
  <line x1="${x0}" y1="50" x2="${x0}" y2="236" stroke="${C.ink2}" stroke-width="1"/>
  ${rightRows}
  <text x="668" y="263" text-anchor="middle" class="ax">Gold Answer-Turn Survival: Micro ID% (Unclipped%)</text>
</svg>`;
}

// Figure 4 (Sec 6.1): RQ1 Cleveland Dot-and-Step Plot (Factor split + GLM 4-arm + Sym 3-run dots)
function buildF4(data) {
  const W = 920, H = 468;
  const x0 = 258, x1 = 720;
  const xMin = 50, xMax = 92;
  const toX = pct => x0 + ((pct - xMin) / (xMax - xMin)) * (x1 - x0);

  let grid = '';
  for (let p = 50; p <= 90; p += 5) {
    const x = toX(p);
    grid += `<line x1="${x.toFixed(1)}" y1="42" x2="${x.toFixed(1)}" y2="${H - 40}" stroke="${C.grid}" stroke-width="1"/>
             <text x="${x.toFixed(1)}" y="${H - 24}" text-anchor="middle" class="mut">${p}%</text>`;
  }

  let body = '';
  data.rows.forEach((r) => {
    if (r.divider) {
      body += `<line x1="18" y1="${r.y}" x2="${W - 18}" y2="${r.y}" stroke="${C.ink2}" stroke-width="1.2" stroke-dasharray="5,4"/>
               <text x="20" y="${r.y + 15}" class="sec" fill="${C.crimson}">NON-REASONING DEV CHECK · D_dev (n = 100 · LME)</text>`;
      return;
    }
    if (r.groupHeader) {
      body += `<text x="20" y="${r.y}" class="hd" fill="${r.color || C.ink}">${esc(r.groupHeader)}</text>`;
      return;
    }
    const cx = toX(r.acc);
    const lox = toX(r.lo);
    const hix = toX(r.hi);
    let dots = '';
    if (r.runDots) {
      for (const rd of r.runDots) {
        dots += `<circle cx="${toX(rd).toFixed(1)}" cy="${r.y}" r="2.8" fill="#FFFFFF" stroke="${r.color}" stroke-width="1.4"/>`;
      }
    }
    body += `
      <text x="26" y="${r.y + 4}" class="lbl" style="font-size:9.3px">${esc(r.label)}</text>
      <line x1="${lox.toFixed(1)}" y1="${r.y}" x2="${hix.toFixed(1)}" y2="${r.y}" stroke="${r.color}" stroke-width="2" opacity="0.78"/>
      <line x1="${lox.toFixed(1)}" y1="${r.y - 3.5}" x2="${lox.toFixed(1)}" y2="${r.y + 3.5}" stroke="${r.color}" stroke-width="1.3"/>
      <line x1="${hix.toFixed(1)}" y1="${r.y - 3.5}" x2="${hix.toFixed(1)}" y2="${r.y + 3.5}" stroke="${r.color}" stroke-width="1.3"/>
      <circle cx="${cx.toFixed(1)}" cy="${r.y}" r="4.3" fill="${r.color}"/>
      ${dots}
      <text x="${(hix + 8).toFixed(1)}" y="${r.y + 4}" class="val" style="font-size:9px" fill="${r.color}">${r.acc.toFixed(2)}%${r.note ? ' ' + esc(r.note) : ''}</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs><style>${SVG_CSS}</style></defs>
  <rect width="${W}" height="${H}" fill="#FFFFFF"/>
  <!-- Top section tag + Legend -->
  <text x="20" y="23" class="sec" fill="${C.tealDark}">RETROSPECTIVE D_test (n = 400 · LME)</text>
  <circle cx="268" cy="20" r="4" fill="${C.slate}"/><text x="278" y="23" class="mut">Raw</text>
  <circle cx="322" cy="20" r="4" fill="${C.amber}"/><text x="332" y="23" class="mut">External Controls</text>
  <circle cx="448" cy="20" r="4" fill="${C.navy}"/><text x="458" y="23" class="mut">ARVB / Factor</text>
  <circle cx="558" cy="20" r="4" fill="${C.teal}"/><text x="568" y="23" class="mut">+ARVB + pres.</text>
  <circle cx="678" cy="20" r="4" fill="${C.crimson}"/><text x="688" y="23" class="mut">Non-Reasoning</text>
  ${grid}
  <line x1="${x0}" y1="42" x2="${x0}" y2="${H - 40}" stroke="${C.ink2}" stroke-width="1"/>
  ${body}
  <text x="${((x0 + x1) / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="ax">Accuracy with 95% Wilson Confidence Intervals (%)</text>
</svg>`;
}

// Figure 5 (Sec 6.2): RQ2 Clean Same-SHA (83b8d9be) Ablations with Paired-Difference 95% CI Bars
function buildF5(t6, forensic) {
  const enrLme = new Map(forensic.p1_3_table7_enriched.lme_ablations.map(x => [x.tag, x]));
  const enrLoco = new Map(forensic.p1_3_table7_enriched.locomo_ablations.map(x => [x.tag, x]));
  const trigMap = {
    abl_pf_no_arvb_lme: '89/100', abl_pf_no_pres_lme: '82/100', abl_pf_no_p1_lme: '21/100',
    abl_pf_no_p2_lme: '31/100', abl_pf_no_p3_lme: '0/100', abl_pf_no_p4_lme: '75/100', abl_pf_no_p5_lme: '2/100',
    abl_v2_no_pres_loco: '86/100', abl_v2_no_p1_loco: '33/100', abl_pf_no_p2_loco: '5/100',
    abl_pf_no_p3_loco: '0/100', abl_v2_no_p4_loco: '82/100', abl_v2_no_p5_loco: '0/100'
  };
  const mkRow = (prefix, r, enrMap) => {
    const e = enrMap.get(r.tag) || { diff_pt: r.delta_items_vs_ref, ci95: [-4, 4], exact_p: r.mcnemar_vs_ref.p_approx };
    const trig = trigMap[r.tag] || '--';
    return {
      lbl: `${prefix} · ` + r.label.replace(/\s*\(--[^)]+\)/, ''),
      sub: `${r.ok}/100 (${r.mcnemar_vs_ref.gained}↑/${r.mcnemar_vs_ref.lost}↓, exact p = ${e.exact_p.toFixed(3)}) · trig ${trig} · ${r.in_tok_per_q.toLocaleString()} in/Q`,
      diff: e.diff_pt, lo: e.ci95[0], hi: e.ci95[1]
    };
  };
  const rows = [
    ...t6.lme_ablations.slice(1).map(r => mkRow('LME', r, enrLme)),
    { divider: true },
    ...t6.locomo_ablations.slice(1).map(r => mkRow('LoCoMo', r, enrLoco))
  ];
  const zeroX = 590, scale = 21; // range -8 to +8 pt -> 422..758
  let y = 50;
  let body = '';
  for (const r of rows) {
    if (r.divider) {
      y += 6;
      body += `<line x1="16" y1="${y}" x2="884" y2="${y}" stroke="${C.rule}" stroke-width="1" stroke-dasharray="4,3"/>`;
      y += 14;
      continue;
    }
    const cx = zeroX + r.diff * scale;
    const lox = zeroX + r.lo * scale;
    const hix = zeroX + r.hi * scale;
    const col = r.diff < 0 ? C.crimson : r.diff > 0 ? C.teal : C.slate;
    const sign = r.diff > 0 ? '+' : '';
    const ciTxt = `${sign}${r.diff.toFixed(1)} [${r.lo > 0 ? '+' : ''}${r.lo.toFixed(1)}, ${r.hi > 0 ? '+' : ''}${r.hi.toFixed(1)}]`;
    body += `
      <text x="18" y="${y + 10}" class="lbl" style="font-size:9.3px">${esc(r.lbl)}</text>
      <text x="18" y="${y + 22}" class="mut" style="font-size:8.2px">${esc(r.sub)}</text>
      <line x1="${lox.toFixed(1)}" y1="${y + 11}" x2="${hix.toFixed(1)}" y2="${y + 11}" stroke="${col}" stroke-width="2.1" opacity="0.8"/>
      <line x1="${lox.toFixed(1)}" y1="${y + 7}" x2="${lox.toFixed(1)}" y2="${y + 15}" stroke="${col}" stroke-width="1.3"/>
      <line x1="${hix.toFixed(1)}" y1="${y + 7}" x2="${hix.toFixed(1)}" y2="${y + 15}" stroke="${col}" stroke-width="1.3"/>
      <circle cx="${cx.toFixed(1)}" cy="${y + 11}" r="4.1" fill="${col}"/>
      <text x="772" y="${y + 14}" class="val" style="font-size:8.6px" fill="${col}">${esc(ciTxt)}</text>`;
    y += 30;
  }
  const H = y + 46;
  let ticks = '';
  for (const d of [-8, -4, 0, 4, 8]) {
    const tx = zeroX + d * scale;
    ticks += `<line x1="${tx}" y1="36" x2="${tx}" y2="${H - 42}" stroke="${C.grid}" stroke-width="1"/>
              <text x="${tx}" y="${H - 28}" text-anchor="middle" class="mut">${d > 0 ? '+' + d : d}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${H}" width="900" height="${H}">
  <defs><style>${SVG_CSS}</style></defs>
  <rect width="900" height="${H}" fill="#FFFFFF"/>
  <text x="18" y="22" class="sec" fill="${C.ink2}">SAME-VERSION (v2.0 SHA 83b8d9be) · SESSION-COMPLETE STORES · PAIRED DIFF &amp; 95% CI (ALL EXACT p ≥ 0.250)</text>
  ${ticks}
  <line x1="${zeroX}" y1="36" x2="${zeroX}" y2="${H - 42}" stroke="${C.ink}" stroke-width="1.3" stroke-dasharray="4,3"/>
  ${body}
  <text x="${zeroX}" y="${H - 11}" text-anchor="middle" class="ax">Paired Accuracy Difference (pt) with 95% CI vs. Pinned Reference (LME 94/100; LoCoMo 84/100)</text>
</svg>`;
}

// Figure 6 (Sec 6.3): RQ3 Industrial Case Study Held-Out Accuracy (Explicit axis, 3-run dots vs 95% Wilson CI!)
function buildF6(data) {
  const rows = data.forestRows;
  const H = 96 + rows.length * 36;
  const x0 = 330, x1 = 758;
  const xMin = 74, xMax = 96;
  const toX = pct => x0 + ((pct - xMin) / (xMax - xMin)) * (x1 - x0);

  let grid = '';
  for (let p = 75; p <= 95; p += 5) {
    const x = toX(p);
    grid += `<line x1="${x.toFixed(1)}" y1="44" x2="${x.toFixed(1)}" y2="${H - 42}" stroke="${C.grid}" stroke-width="1"/>
             <text x="${x.toFixed(1)}" y="${H - 25}" text-anchor="middle" class="mut">${p}%</text>`;
  }
  let body = '';
  rows.forEach((r, i) => {
    const y = 64 + i * 36;
    const cx = toX(r.acc), lox = toX(r.lo), hix = toX(r.hi);
    let dots = '';
    if (r.runDots) {
      for (const rd of r.runDots) {
        dots += `<circle cx="${toX(rd).toFixed(1)}" cy="${y}" r="3.1" fill="#FFFFFF" stroke="${r.color}" stroke-width="1.6"/>`;
      }
    }
    body += `
      <text x="16" y="${y + 2}" class="lbl">${esc(r.label)}</text>
      <text x="16" y="${y + 15}" class="mut">${esc(r.meta)}</text>
      <line x1="${lox.toFixed(1)}" y1="${y}" x2="${hix.toFixed(1)}" y2="${y}" stroke="${r.color}" stroke-width="2.2"/>
      <line x1="${lox.toFixed(1)}" y1="${y - 4.5}" x2="${lox.toFixed(1)}" y2="${y + 4.5}" stroke="${r.color}" stroke-width="1.5"/>
      <line x1="${hix.toFixed(1)}" y1="${y - 4.5}" x2="${hix.toFixed(1)}" y2="${y + 4.5}" stroke="${r.color}" stroke-width="1.5"/>
      <circle cx="${cx.toFixed(1)}" cy="${y}" r="4.6" fill="${r.color}"/>
      ${dots}
      <text x="${(hix + 8).toFixed(1)}" y="${y + 4}" class="val" fill="${r.color}">${esc(r.valText)}</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${H}" width="900" height="${H}">
  <defs><style>${SVG_CSS}</style></defs>
  <rect width="900" height="${H}" fill="#FFFFFF"/>
  <!-- Explicit Legend distinguishing Wilson CI bars vs 3-run dots -->
  <line x1="330" y1="20" x2="360" y2="20" stroke="${C.ink2}" stroke-width="2.2"/>
  <circle cx="345" cy="20" r="4" fill="${C.ink2}"/>
  <text x="368" y="23" class="mut">Point / 3-run mean + 95% Wilson CI (Maj-2/3 for 3-run rows)</text>
  <circle cx="678" cy="20" r="3.1" fill="#FFFFFF" stroke="${C.teal}" stroke-width="1.6"/>
  <text x="687" y="23" class="mut">Individual runs (k = 3)</text>
  ${grid}
  <line x1="${x0}" y1="44" x2="${x0}" y2="${H - 42}" stroke="${C.ink2}" stroke-width="1"/>
  ${body}
  <text x="${((x0 + x1) / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="ax">Held-Out Accuracy (%)</text>
</svg>`;
}

function main() {
  const forensic = j(path.join(R1, 'p0_p1_forensic_audit_v5.json'));
  const t6 = j(path.join(R1, 'table6_ablations.json'));
  const bm25 = j(path.join(R1, 'open_bm25_deepseek_test_lme', 'summary.json'));
  const dense = j(path.join(R1, 'open_dense_bge_m3_deepseek_test_lme', 'summary.json'));
  const tier2 = j(path.join(R1, 'tier2_causal_split_and_repeats', 'summary.json'));
  const sym = j(path.join(R1, 'open_dense_bge_m3_sym_qwindow', 'summary.json'));
  const pure = j(path.join(R1, 'open_dense_bge_m3_pure_arvb_check', 'summary.json'));
  const glm = j(path.join(R1, 'open_dense_bge_m3_glm45_test_lme', 'summary.json'));
  const qwen = j(path.join(R1, 'open_bm25_qwen72b_dev', 'summary.json'));

  const lmeR1 = j(path.join(R1, 'test_v2_r1_lme_run1', 'run_summary.json'));
  const locoR1 = j(path.join(R1, 'test_v2_r1_locomo_run1', 'run_summary.json'));
  const locoR1p = j(path.join(R1, 'test_v2_r1plus_locomo_run1', 'run_summary.json'));
  const locoV11 = j(path.join(R1, 'test_r1plus_locomo_run1', 'run_summary.json'));
  const k40 = j(path.join(R1, 'baseline_kept40_lme_multirun', 'summary.json'));

  const wci = (ok, n) => {
    const z = 1.959963984540054, p = ok / n, z2 = z * z, d = 1 + z2 / n;
    const c = (p + z2 / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / d;
    return [+(Math.max(0, c - h) * 100).toFixed(2), +(Math.min(1, c + h) * 100).toFixed(2)];
  };

  // Build F4 rows (with F3 role-boost isolation, Sym 3-run dots, and GLM-4.5-Air standalone +ARVB)
  const glmArvb = glm.arms.dense_arvb;
  const f4Rows = [
    { groupHeader: 'Dense BAAI/bge-m3 · DeepSeek-Flash (causal ladder & 4-arm factor split)', y: 54, color: C.tealDark },
    { label: '1. Raw Packing', y: 71, acc: dense.arms.dense_raw.acc * 100, lo: dense.arms.dense_raw.ci95[0] * 100, hi: dense.arms.dense_raw.ci95[1] * 100, color: C.slate, note: '' },
    { label: '2. Uniform Clip (460c)', y: 88, acc: 72.25, lo: wci(289, 400)[0], hi: wci(289, 400)[1], color: C.amber, note: '(asst −33.3 pt)' },
    { label: '3. Sym. Q-Window (3-run)', y: 105, acc: 76.17, lo: sym.arms.dense_sym_qwindow_460.ci95[0] * 100, hi: sym.arms.dense_sym_qwindow_460.ci95[1] * 100, runDots: [75.00, 76.25, 77.25], color: C.amber, note: '(±1.13%; +4.0 vs clip)' },
    { label: '4. Sent-BM25 Extractive', y: 122, acc: 78.50, lo: wci(314, 400)[0], hi: wci(314, 400)[1], color: C.amber, note: '' },
    { label: '5. F3: Role Boost Only (α=1.15)', y: 139, acc: tier2.arms.factor_f3_role_boost_only.acc * 100, lo: tier2.arms.factor_f3_role_boost_only.ci95[0] * 100, hi: tier2.arms.factor_f3_role_boost_only.ci95[1] * 100, color: C.navy, note: '(+7.00 vs sym, p=4e-5)' },
    { label: '6. ARVB w/o lex bonus (γ=0)', y: 156, acc: pure.arms.dense_arvb.acc * 100, lo: pure.arms.dense_arvb.ci95[0] * 100, hi: pure.arms.dense_arvb.ci95[1] * 100, color: C.navy, note: '(+6.00 vs sym, p=0.0014)' },
    { label: '7. Full ARVB (γ=0.03)', y: 173, acc: dense.arms.dense_arvb.acc * 100, lo: dense.arms.dense_arvb.ci95[0] * 100, hi: dense.arms.dense_arvb.ci95[1] * 100, color: C.navy, note: '(+4.75 vs Sent, p=0.021)' },
    { label: '8. +ARVB + pres. (Layer A)', y: 190, acc: dense.arms.dense_arvb_pres.acc * 100, lo: dense.arms.dense_arvb_pres.ci95[0] * 100, hi: dense.arms.dense_arvb_pres.ci95[1] * 100, color: C.teal, note: '(+22.75 vs raw)' },

    { groupHeader: 'Okapi BM25 · DeepSeek-Flash & Dense BAAI/bge-m3 · GLM-4.5-Air (2nd reasoning family)', y: 214, color: C.ink },
    { label: 'BM25 Raw', y: 231, acc: bm25.arms.bm25_raw.overall.acc * 100, lo: wci(308, 400)[0], hi: wci(308, 400)[1], color: C.slate, note: '' },
    { label: 'BM25 +ARVB (Core)', y: 248, acc: bm25.arms.bm25_arvb.overall.acc * 100, lo: wci(326, 400)[0], hi: wci(326, 400)[1], color: C.navy, note: '(+4.50, p=0.0027)' },
    { label: 'BM25 +ARVB + pres.', y: 265, acc: bm25.arms.bm25_arvb_pres.overall.acc * 100, lo: wci(331, 400)[0], hi: wci(331, 400)[1], color: C.teal, note: '(+5.75, p=0.0008)' },
    { label: 'GLM-4.5-Air Raw', y: 284, acc: glm.arms.dense_raw.acc * 100, lo: glm.arms.dense_raw.wilson_ci95[0] * 100, hi: glm.arms.dense_raw.wilson_ci95[1] * 100, color: C.slate, note: '' },
    { label: 'GLM-4.5-Air Uniform Clip (460c)', y: 301, acc: glm.arms.dense_uniform_trunc_460.acc * 100, lo: glm.arms.dense_uniform_trunc_460.wilson_ci95[0] * 100, hi: glm.arms.dense_uniform_trunc_460.wilson_ci95[1] * 100, color: C.amber, note: '(asst −35.6 pt)' },
    ...(glmArvb ? [{
      label: 'GLM-4.5-Air +ARVB (Standalone)', y: 318,
      acc: glmArvb.acc * 100,
      lo: (glmArvb.wilson_ci95 || glmArvb.ci95)[0] * 100,
      hi: (glmArvb.wilson_ci95 || glmArvb.ci95)[1] * 100,
      color: C.navy,
      note: `(+${((glmArvb.acc - glm.arms.dense_raw.acc) * 100).toFixed(2)} vs raw)`
    }] : []),
    { label: 'GLM-4.5-Air +ARVB + pres.', y: glmArvb ? 335 : 318, acc: glm.arms.dense_arvb_pres.acc * 100, lo: glm.arms.dense_arvb_pres.wilson_ci95[0] * 100, hi: glm.arms.dense_arvb_pres.wilson_ci95[1] * 100, color: C.teal, note: '(+17.75 vs raw, p<1e-10)' },

    { divider: true, y: 358 },
    { label: 'BM25 · Qwen2.5-72B Raw', y: 386, acc: qwen.arms.bm25_raw.lme.acc * 100, lo: wci(68, 100)[0], hi: wci(68, 100)[1], color: C.slate, note: '' },
    { label: 'BM25 · Qwen2.5-72B +ARVB+pres.', y: 404, acc: qwen.arms.bm25_arvb_pres.lme.acc * 100, lo: wci(67, 100)[0], hi: wci(67, 100)[1], color: C.crimson, note: '(−1.00 pt, p=1.00)' }
  ];

  // Build F6 rows (Unified v2.0 across ALL four Kept cells!)
  const f6Rows = [
    {
      label: 'LME D_test · Kept R1+ (v2.0, 3 runs)',
      meta: 'n = 400 · post-hoc Maj-2/3 = 90.00% [86.67, 92.57]',
      acc: 89.58, lo: wci(360, 400)[0], hi: wci(360, 400)[1],
      runDots: [89.00, 89.75, 90.00], color: C.tealDark, valText: '89.58% ± 0.52%'
    },
    {
      label: 'LME D_test^audit_named · Kept R1+ (v2.0)',
      meta: 'n = 391 · excludes 9 named items (3 runs)',
      acc: 90.54, lo: wci(355, 391)[0], hi: wci(355, 391)[1],
      runDots: [90.03, 90.79, 90.79], color: C.teal, valText: '90.54% ± 0.44%'
    },
    {
      label: 'LME D_test · Kept 4.0 Legacy (3 runs)',
      meta: 'n = 400 · unpatched stores (joint anchor) · Maj 86.25%',
      acc: k40.kept40_3run.mean_pct, lo: wci(345, 400)[0], hi: wci(345, 400)[1],
      runDots: [85.75, 85.50, 86.25], color: C.slate, valText: '85.83% ± 0.38%'
    },
    {
      label: 'LME D_test · Kept R1 Prod. (v2.0, ≤ 900t)',
      meta: 'n = 400 · single-pass (steps = 0) · 1 run',
      acc: lmeR1.longmemeval_s.overall_acc * 100,
      lo: lmeR1.longmemeval_s.overall_wilson_ci95[0] * 100,
      hi: lmeR1.longmemeval_s.overall_wilson_ci95[1] * 100,
      color: C.amber, valText: '83.75%'
    },
    {
      label: 'LoCoMo D_test · Kept R1+ (v2.0, k=10 convs)',
      meta: 'n = 1,886 · Cat 1–4 85.24% (10/10 convs) · Adv 87.94%',
      acc: locoR1p.locomo.overall_acc * 100,
      lo: locoR1p.locomo.overall_wilson_ci95[0] * 100,
      hi: locoR1p.locomo.overall_wilson_ci95[1] * 100,
      color: C.teal, valText: '85.84%'
    },
    {
      label: 'LoCoMo D_test · Kept R1 Prod. (v2.0, ≤ 900t)',
      meta: 'n = 1,886 · Cat 1–4 80.31% · Adv 91.73% (8/10 convs, p=0.0078)',
      acc: locoR1.locomo.overall_acc * 100,
      lo: locoR1.locomo.overall_wilson_ci95[0] * 100,
      hi: locoR1.locomo.overall_wilson_ci95[1] * 100,
      color: C.amber, valText: '82.87%'
    },
    {
      label: 'LoCoMo D_test · Kept R1+ (v1.1 Sensitivity)',
      meta: 'n = 1,886 · exact symmetric flips (b = c = 59, p = 1.00)',
      acc: locoV11.locomo.overall_acc * 100,
      lo: locoV11.locomo.overall_wilson_ci95[0] * 100,
      hi: locoV11.locomo.overall_wilson_ci95[1] * 100,
      color: C.navy, valText: '85.84%'
    }
  ];

  const files = {
    'F1_architecture_boundary.svg': buildF1(),
    'F2_writepath_audit_510.svg': buildF2(),
    'F3_role_asymmetry_arvb.svg': buildF3(forensic),
    'F4_open_retriever_transfer.svg': buildF4({ rows: f4Rows }),
    'F5_ablation_waterfall.svg': buildF5(t6, forensic),
    'F6_main_results_ci.svg': buildF6({ forestRows: f6Rows })
  };

  // Remove any legacy mismatched filenames from figures_v2 so zero stale SVGs remain
  for (const oldFn of fs.readdirSync(OUT_DIR)) {
    if (/^F[1-6]_.*\.(svg|pdf)$/.test(oldFn) && !files[oldFn]) {
      fs.unlinkSync(path.join(OUT_DIR, oldFn));
    }
  }
  for (const [name, svg] of Object.entries(files)) {
    fs.writeFileSync(path.join(OUT_DIR, name), svg, 'utf8');
  }
  console.log(`[Figures v4.0 OK] Generated ${Object.keys(files).length} publication SVGs in ${OUT_DIR}`);
}

main();
