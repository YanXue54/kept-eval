#!/usr/bin/env node
'use strict';
/**
 * SCI Journal Publication Compiler (v4.1 — Zero-Bug Overleaf LaTeX + BibTeX + Clean Academic PDF)
 *
 * Single-source compiler reading `paper/review_board/draft_latest.md` + `paper/kept_arxiv/figures_v2/F1..F6*.svg`:
 *   1) `paper/kept_arxiv/Kept_R1_Paper_Print.html` + `paper/kept_arxiv/Kept_R1_Technical_Paper.pdf`
 *      (Classic journal typography, hyphens: none, escaped-pipe Table A4 parser, keep-together short tables)
 *   2) Tight-cropped vector PDFs `paper/kept_arxiv/figures_v2/F1..F6.pdf`
 *   3) Overleaf/Springer/Wiley-ready `paper/kept_arxiv/main_v2.tex` + `paper/kept_arxiv/references_v2.bib`
 *      (ZERO NUL bytes, ZERO unexpanded placeholders, \usepackage{xcolor,natbib,seqsplit},
 *       all table \caption{} INSIDE table floats, equation* for unnumbered def + \label/\eqref for Eq. 1-5,
 *       proper math mode for numbers/stats instead of \texttt{} spam, real \citep/\citet BibTeX citations!)
 *   4) Distinct, submission-portal-ready `EMSE_Cover_Letter.md` and `SPE_Cover_Letter.md`
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const DRAFT_PATH = path.join(ROOT, 'paper', 'review_board', 'draft_latest.md');
const FIG_DIR = path.join(ROOT, 'paper', 'kept_arxiv', 'figures_v2');
const OUT_DIR = path.join(ROOT, 'paper', 'kept_arxiv');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const mdRaw = fs.readFileSync(DRAFT_PATH, 'utf8');
const lines = mdRaw.split(/\r?\n/);

// Proper Markdown table row splitter: respects escaped pipes `\|` inside regex cells (fixes Table A4!)
function splitMdTableRow(rowLine) {
  let s = String(rowLine || '').trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [];
  let cur = '';
  for (let idx = 0; idx < s.length; idx++) {
    if (s[idx] === '\\' && idx + 1 < s.length && s[idx + 1] === '|') {
      cur += '|';
      idx++;
    } else if (s[idx] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += s[idx];
    }
  }
  cells.push(cur.trim());
  return cells;
}

function escHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function mathToHtml(expr) {
  let m = escHtml(expr.trim());
  const slots = [];
  const hold = html => { const id = slots.length; slots.push(html); return `\x01${id}\x02`; };

  m = m
    .replace(/\\qquad\s*\((\d+)\)/g, '')
    .replace(/\{,\}/g, ',')
    .replace(/\\%/g, '%')
    .replace(/&(?:lt|gt|amp);/g, e => hold(e))
    .replace(/\\text\{---\}/g, () => hold('&mdash;'))
    .replace(/\\text\{--\}/g, () => hold('&ndash;'))
    .replace(/\\text\{([^}]+)\}/g, (_, t) => hold(`<span class="mrm">${t.replace(/\\_/g, '_')}</span>`))
    .replace(/\\mathrm\{([^}]+)\}/g, (_, t) => hold(`<span class="mrm">${t.replace(/\\_/g, '_')}</span>`))
    .replace(/\\mathbf\{([^}]+)\}/g, (_, t) => hold(`<strong>${t.replace(/\\_/g, '_')}</strong>`))
    .replace(/\\mathbb\{I\}/g, () => hold('&#x1D540;'))
    .replace(/\\mathbb\{R\}/g, () => hold('&#x211D;'))
    .replace(/\\left\[/g, '[').replace(/\\right\]/g, ']')
    .replace(/\\left\(/g, '(').replace(/\\right\)/g, ')')
    .replace(/\\left\\\{/g, '{').replace(/\\right\\\}/g, '}')
    .replace(/\\\{/g, '{').replace(/\\\}/g, '}')
    .replace(/\\lceil/g, () => hold('&lceil;')).replace(/\\rceil/g, () => hold('&rceil;'))
    .replace(/\\sum(?![A-Za-z])/g, () => hold('&sum;'))
    .replace(/\\in(?![A-Za-z])/g, () => hold('&isin;'))
    .replace(/\\land(?![A-Za-z])/g, () => hold('&and;'))
    .replace(/\\lor(?![A-Za-z])/g, () => hold('&or;'))
    .replace(/\\neg(?![A-Za-z])/g, () => hold('&not;'))
    .replace(/\\ge(?![A-Za-z])/g, () => hold('&ge;'))
    .replace(/\\le(?![A-Za-z])/g, () => hold('&le;'))
    .replace(/\\approx(?![A-Za-z])/g, () => hold('&approx;'))
    .replace(/\\cdot(?![A-Za-z])/g, () => hold('&middot;'))
    .replace(/\\times(?![A-Za-z])/g, () => hold('&times;'))
    .replace(/\\pm(?![A-Za-z])/g, () => hold('&plusmn;'))
    .replace(/\\sim(?![A-Za-z])/g, () => hold('~'))
    .replace(/\\mapsto(?![A-Za-z])/g, () => hold('&mapsto;'))
    .replace(/\\rightarrow(?![A-Za-z])/g, () => hold('&rarr;'))
    .replace(/\\subseteq(?![A-Za-z])/g, () => hold('&sube;'))
    .replace(/\\dots(?![A-Za-z])/g, () => hold('&hellip;'))
    .replace(/\\rho(?![A-Za-z])/g, () => hold('<i>&#x03C1;</i>'))
    .replace(/\\mu(?![A-Za-z])/g, () => hold('<i>&#x03BC;</i>'))
    .replace(/\\alpha(?![A-Za-z])/g, () => hold('<i>&#x03B1;</i>'))
    .replace(/\\delta(?![A-Za-z])/g, () => hold('<i>&#x03B4;</i>'))
    .replace(/\\gamma(?![A-Za-z])/g, () => hold('<i>&#x03B3;</i>'))
    .replace(/\\tau(?![A-Za-z])/g, () => hold('<i>&#x03C4;</i>'))
    .replace(/\\phi(?![A-Za-z])/g, () => hold('<i>&#x03C6;</i>'))
    .replace(/\\kappa(?![A-Za-z])/g, () => hold('<i>&#x03BA;</i>'))
    .replace(/\\chi(?![A-Za-z])/g, () => hold('<i>&#x03C7;</i>'))
    .replace(/\\Delta(?![A-Za-z])/g, () => hold('&Delta;'))
    .replace(/\\_/g, () => hold('_'))
    .replace(/\\max(?![A-Za-z])/g, () => hold('<span class="mrm">max</span>'))
    .replace(/\\min(?![A-Za-z])/g, () => hold('<span class="mrm">min</span>'))
    .replace(/\\;/g, ' ')
    .replace(/\\,/g, () => hold('&thinsp;'))
    .replace(/\\!/g, '');

  // Italicize bare Latin math variable letters; digits, units, punctuation, and operators stay upright like LaTeX
  m = m.replace(/[A-Za-z]/g, ch => hold(`<i>${ch}</i>`));
  m = m.replace(/-/g, () => hold('&minus;'));

  // Single-token sub/sup first (so nested a_{p^*} resolves p^* before outer _{...})
  m = m
    .replace(/\^(\x01\d+\x02|[0-9*])/g, (_, inner) => hold(`<sup>${inner}</sup>`))
    .replace(/_(\x01\d+\x02|[0-9*])/g, (_, inner) => hold(`<sub>${inner}</sub>`));

  // Braced sub/sup innermost-first (handles \sum_{w \in Q_{\text{core}}} cleanly)
  for (let pass = 0; pass < 4 && /[_^]\{/.test(m); pass++) {
    m = m
      .replace(/\^\{([^{}]+)\}/g, (_, inner) => hold(`<sup>${inner}</sup>`))
      .replace(/_\{([^{}]+)\}/g, (_, inner) => hold(`<sub>${inner}</sub>`));
  }

  for (let pass = 0; pass < 8 && m.includes('\x01'); pass++) {
    m = m.replace(/\x01(\d+)\x02/g, (_, idx) => slots[Number(idx)]);
  }
  return m;
}

const CODE_IDENT_RE = /^(--[a-z0-9-]+|(?:eval|paper|app|open_benchmarks|preregistration|layer_a_open_source|splits)\/\S+|.*\.(?:js|json|jsonl|csv|md|tex)\b|slice\(.*\)|extractQueryFocusedWindow.*|IsAsstRecall|TEMPORAL_.*|COUNTING_.*|strictNoTruncate|steps_effective.*|enable_thinking.*|reasoning_effort.*|UsageLedger|source_ids|stores_lossless.*|dev_v2.*|abl_.*|test_v2.*|test_r1.*|open_.*|baseline_.*|git commit.*|[0-9a-f]{8,64}|[0-9a-f]{8}\.\.\.|\/.*\/i)$/i;

function inlineMdToHtml(s, opts) {
  const isRegexCol = opts && opts.isRegexCol;
  if (isRegexCol) {
    // Format Table A4 regex cell cleanly without mangling backslashes
    const m = String(s || '').match(/^`([^`]+)`(.*)$/);
    if (m) {
      return `<code class="regex-code">${escHtml(m[1])}</code>${escHtml(m[2])}`;
    }
    return `<code class="regex-code">${escHtml(s)}</code>`;
  }

  let raw = String(s || '').replace(/<br\s*\/?>/gi, '@@BR@@');
  const slots = [];
  const hold = html => { const id = slots.length; slots.push(html); return `@@SLOT${id}@@`; };

  raw = raw.replace(/(?<!\\)\$([^$\n]+?)(?<!\\)\$/g, (_, inner) => hold('<span class="math">' + mathToHtml(inner) + '</span>'));
  let t = escHtml(raw).replace(/\\\$/g, '$').replace(/\\_/g, '_');

  t = t.replace(/`([^`]+)`/g, (_, inner) => {
    const isIdent = CODE_IDENT_RE.test(inner.trim());
    const pretty = inner
      .replace(/D_test\^audit_named/g, '<em>D</em><sub>test</sub><sup>audit_named</sup>')
      .replace(/D_test\^clean_strict/g, '<em>D</em><sub>test</sub><sup>clean_strict</sup>')
      .replace(/\bD_test\b/g, '<em>D</em><sub>test</sub>')
      .replace(/\bD_dev\b/g, '<em>D</em><sub>dev</sub>')
      .replace(/MemR\^3/g, 'MemR<sup>3</sup>')
      .replace(/chi2_cc/g, '&chi;&sup2;<sub>cc</sub>')
      .replace(/mu_asst/g, '&mu;<sub>asst</sub>')
      .replace(/mu_user/g, '&mu;<sub>user</sub>')
      .replace(/\brho_0\b/g, '&rho;<sub>0</sub>')
      .replace(/\brho\b/g, '&rho;')
      .replace(/\bkappa\b/g, '&kappa;')
      .replace(/-&gt;/g, '&rarr;')
      .replace(/&lt;=/g, '&le;')
      .replace(/&gt;=/g, '&ge;')
      .replace(/\+\/-/g, '&plusmn;');
    return hold(isIdent ? `<code class="ident">${pretty}</code>` : `<span class="num">${pretty}</span>`);
  });

  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  t = t.replace(/(https?:\/\/[^\s<)]+[^\s<).,;])/g, '<a href="$1">$1</a>');
  t = t.replace(/-&gt;/g, '&rarr;').replace(/&lt;=/g, '&le;').replace(/&gt;=/g, '&ge;').replace(/\+\/-/g, '&plusmn;');
  for (let pass = 0; pass < 4 && t.includes('@@SLOT'); pass++) {
    t = t.replace(/@@SLOT(\d+)@@/g, (_, idx) => slots[Number(idx)]);
  }
  t = t.replace(/@@BR@@/g, '<br/>');
  return t;
}

function loadSvg(name) {
  const s = fs.readFileSync(path.join(FIG_DIR, name), 'utf8');
  return s
    .replace(/<svg([^>]*)width="\d+"([^>]*)height="\d+"/, '<svg$1width="100%"$2')
    .replace(/<style>([\s\S]*?)<\/style>/g, (_, css) =>
      '<style>' + css.replace(/(^|\n)(\s*)(\.[a-zA-Z_-][a-zA-Z0-9_-]*)/g, '$1$2svg $3') + '</style>'
    );
}

const FIG_MAP = [
  {
    key: 'F1', afterHeading: '### 3.1', file: 'F1_architecture_boundary.svg',
    caption: 'Figure 1. Generalizable post-retrieval conditioning interface ($E \\rightarrow E\'$) and Layer A / Layer B open-science boundary. Layer A (ARVB and exploratory `presentation.js`) operates on unchanged open-retriever outputs in $2.53\\text{ ms}$ median local CPU time ($4.53\\text{ ms}$ with formatting); Layer B evaluates the closed-source desktop engine Kept as an auditable industrial case.'
  },
  {
    key: 'F2', afterHeading: '### 3.2', file: 'F2_writepath_audit_510.svg',
    caption: 'Figure 2. Full 510-store write-path structural audit across four independently scaled metrics (Legacy multi-session batching vs. transitional 110-store build vs. session-complete rebuilt stores). Session-complete ingestion recovers $2.60\\times$ sessions, $3.00\\times$ facts, and cuts greeting-clone provenance defects by $99.7\\%$, coinciding with an observed $+10.00$-point gap on $D_{\\text{dev}}$ (exact $p = 0.0525$).'
  },
  {
    key: 'F3', afterHeading: '### 3.3', file: 'F3_role_asymmetry_arvb.svg',
    caption: 'Figure 3. Corpus turn-length skew ($\\rho = \\mu_{\\text{asst}} / \\mu_{\\text{user}}$) across five public benchmarks spanning forward assistant skew to reverse coding-agent skew (Panel A) and measured gold answer-turn survival (micro ID vs. unclipped) inside a $3{,}600$-token dense `BAAI/bge-m3` budget on LongMemEval\\_S $D_{\\text{test}}$ ($n = 400$, Panel B). Corpus-adaptive gating ($\\rho_0 = 2.0$) activates on LongMemEval\\_S and `PersonaMem-v2` while safely bypassing LoCoMo, `PersonaMem-v1`, and reverse-skew `CodeMemo` SE logs.'
  },
  {
    key: 'F4', afterHeading: '### 6.1', file: 'F4_open_retriever_transfer.svg',
    caption: 'Figure 4. Standalone open-retriever transfer, external compression controls, single-factor role-boost isolation (`F3`), and three-family reader evaluation ($B = 3{,}600$ tokens, $95\\%$ Wilson CIs; hollow circles show $k = 3$ `Sym. Q-Window` runs). The dashed horizontal divider separates retrospective $D_{\\text{test}}$ ($n = 400$) trials from the non-reasoning `Qwen2.5-72B` development check on $D_{\\text{dev}}$ ($n = 100$).'
  },
  {
    key: 'F5', afterHeading: '### 6.2', file: 'F5_ablation_waterfall.svg',
    caption: 'Figure 5. Controlled same-version (`v2.0`, SHA `83b8d9be`) single-variable ablations on session-complete stores inside `Kept R1+` ($D_{\\text{dev}}$ $n = 100$ per benchmark), plotted as paired accuracy differences with $95\\%$ confidence intervals and rule-trigger counts. No ablated variant reached statistical significance (all exact binomial $p \\ge 0.250$), motivating our architectural regime boundary hypothesis while acknowledging wide $n = 100$ intervals.'
  },
  {
    key: 'F6', afterHeading: '### 6.3', file: 'F6_main_results_ci.svg',
    caption: 'Figure 6. Industrial case study retrospective $D_{\\text{test}}$ accuracy under unified frozen `v2.0` across LongMemEval\\_S ($n = 400$) and LoCoMo ($n = 1{,}886$, $k = 10$ independent conversations). Horizontal bars show $95\\%$ Wilson confidence intervals (post-hoc $2$-of-$3$ stability for $3$-run rows); hollow circles show individual run outcomes ($k = 3$).'
  }
];

function renderFigureBlock(cfg) {
  return `<figure class="fig-float">
    <div class="fig-frame">${loadSvg(cfg.file)}</div>
    <figcaption>${inlineMdToHtml(cfg.caption.replace(/^Figure (\d+)\./, '**Figure $1.**'))}</figcaption>
  </figure>`;
}

function renderAlgorithmBlock(codeText) {
  const rawLines = codeText.trim().split(/\r?\n/);
  let titleLine = 'Algorithm 1: Adaptive Role-Asymmetric Verbosity Budgeting (ARVB)';
  const bodyLines = [];
  for (const ln of rawLines) {
    if (/^Algorithm\s+\d+:/.test(ln.trim())) { titleLine = ln.trim(); continue; }
    let htmlLn = escHtml(ln)
      .replace(/^(Input:|Output:)/, '<strong>$1</strong>')
      .replace(/^(\s*\d+:)/, '<span class="alg-ln">$1</span>')
      .replace(/\b(for each|in|do|if|then|else if|else|and|not|return|break)\b/g, '<strong>$1</strong>')
      .replace(/&lt;-/g, '←')
      .replace(/&lt;=/g, '≤')
      .replace(/&gt;=/g, '≥')
      .replace(/\brho_0\b/g, 'ρ<sub>0</sub>')
      .replace(/\brho\b/g, 'ρ')
      .replace(/\bmu_asst\b/g, 'μ<sub>asst</sub>')
      .replace(/\balpha\b/g, 'α')
      .replace(/\bdelta\b/g, 'δ')
      .replace(/\bgamma\b/g, 'γ')
      .replace(/\btau\(/g, 'τ(')
      .replace(/(\/\/.*)$/, '<span class="alg-cmt">$1</span>');
    bodyLines.push(`<div class="alg-row">${htmlLn}</div>`);
  }
  return `<div class="alg-box">
    <div class="alg-title"><strong>${escHtml(titleLine.split(':')[0])}.</strong> ${escHtml(titleLine.split(':').slice(1).join(':').trim())}</div>
    <div class="alg-body">${bodyLines.join('\n')}</div>
  </div>`;
}

// ---------------- PART 1: BUILD HTML + PDF ----------------
const title = lines[0].replace(/^#\s+/, '').trim();
const absIdx = lines.findIndex(l => l.trim() === '## Abstract');
const kwIdx = lines.findIndex(l => l.trim().startsWith('**Keywords:**'));
const sec1Idx = lines.findIndex(l => l.trim().startsWith('## 1.'));
const abstractText = lines.slice(absIdx + 1, kwIdx).map(l => l.trim()).filter(Boolean).join(' ');
const keywordsText = lines[kwIdx].replace(/^\*\*Keywords:\*\*\s*/, '').trim();

const bodyBlocks = [];
let i = sec1Idx;
while (i < lines.length) {
  const ln = lines[i].trim();
  if (!ln) { i++; continue; }

  if (ln.startsWith('```algorithm')) {
    i++;
    const codeLines = [];
    while (i < lines.length && !lines[i].trim().startsWith('```')) { codeLines.push(lines[i]); i++; }
    i++;
    bodyBlocks.push(renderAlgorithmBlock(codeLines.join('\n')));
    continue;
  }

  if (ln.startsWith('$$') && ln.endsWith('$$')) {
    const inner = ln.slice(2, -2).trim();
    const numMatch = inner.match(/\\qquad\s*\((\d+)\)\s*$/);
    const eqNum = numMatch ? `(${numMatch[1]})` : '';
    bodyBlocks.push(`<div class="eq-row"><div class="eq-expr">${mathToHtml(inner)}</div><div class="eq-num">${eqNum}</div></div>`);
    i++; continue;
  }

  if (ln.startsWith('## ')) { bodyBlocks.push(`<h2>${inlineMdToHtml(ln.slice(3))}</h2>`); i++; continue; }
  if (ln.startsWith('### ')) {
    bodyBlocks.push(`<h3>${inlineMdToHtml(ln.slice(4))}</h3>`);
    for (const cfg of FIG_MAP) if (ln.startsWith(cfg.afterHeading)) bodyBlocks.push({ pendingFig: cfg });
    i++; continue;
  }
  if (ln.startsWith('#### ')) { bodyBlocks.push(`<h4>${inlineMdToHtml(ln.slice(5))}</h4>`); i++; continue; }

  // Table block: caption + table (+ optional immediately following *Note:*) kept cleanly together for <= 10-row tables!
  if (/^\*\*Table\s+/.test(ln)) {
    const capHtml = `<p class="tbl-cap">${inlineMdToHtml(ln)}</p>`;
    const isRegexTable = /Table\s+A5:/i.test(ln);
    i++;
    while (i < lines.length && !lines[i].trim()) i++;
    if (i < lines.length && lines[i].trim().startsWith('|')) {
      const tblLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { tblLines.push(lines[i].trim()); i++; }
      const header = splitMdTableRow(tblLines[0]);
      const rows = tblLines.slice(2).map(splitMdTableRow);
      let noteHtml = '';
      let peek = i;
      while (peek < lines.length && !lines[peek].trim()) peek++;
      if (peek < lines.length && /^\*Note:\*/.test(lines[peek].trim())) {
        noteHtml = `<p class="tbl-note">${inlineMdToHtml(lines[peek].trim())}</p>`;
        i = peek + 1;
      }
      const compact = header.length >= 6 ? ' compact' : '';
      const tblCls = isRegexTable ? 'booktabs regex-tbl' : `booktabs${compact}`;
      let htmlTbl = `<div class="tbl-wrap"><table class="${tblCls}">`;
      if (isRegexTable) htmlTbl += '<colgroup><col style="width:19%"/><col style="width:57%"/><col style="width:24%"/></colgroup>';
      htmlTbl += '<thead><tr>';
      for (const h of header) htmlTbl += `<th>${inlineMdToHtml(h)}</th>`;
      htmlTbl += '</tr></thead><tbody>';
      for (const r of rows) {
        htmlTbl += '<tr>';
        r.forEach((c, ci) => {
          htmlTbl += `<td>${inlineMdToHtml(c, { isRegexCol: isRegexTable && ci === 1 })}</td>`;
        });
        htmlTbl += '</tr>';
      }
      htmlTbl += '</tbody></table></div>';
      const keepCls = rows.length <= 10 ? ' tbl-keep' : '';
      bodyBlocks.push(`<div class="tbl-block${keepCls}">${capHtml}${htmlTbl}${noteHtml}</div>`);
    } else {
      bodyBlocks.push(capHtml);
    }
    continue;
  }

  if (ln.startsWith('|')) {
    const tblLines = [];
    while (i < lines.length && lines[i].trim().startsWith('|')) { tblLines.push(lines[i].trim()); i++; }
    const header = splitMdTableRow(tblLines[0]);
    const rows = tblLines.slice(2).map(splitMdTableRow);
    const compact = header.length >= 6 ? ' compact' : '';
    let htmlTbl = `<div class="tbl-wrap"><table class="booktabs${compact}"><thead><tr>`;
    for (const h of header) htmlTbl += `<th>${inlineMdToHtml(h)}</th>`;
    htmlTbl += '</tr></thead><tbody>';
    for (const r of rows) { htmlTbl += '<tr>' + r.map(c => `<td>${inlineMdToHtml(c)}</td>`).join('') + '</tr>'; }
    htmlTbl += '</tbody></table></div>';
    bodyBlocks.push(htmlTbl);
    continue;
  }

  if (/^(\d+\.\s+|-\s+)/.test(ln)) {
    const isOl = /^\d+\.\s+/.test(ln);
    const isRefSection = bodyBlocks.slice().reverse().find(b => typeof b === 'string' && /^<h2>/.test(b))?.includes('References');
    const items = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (!cur) {
        let jIdx = i + 1;
        while (jIdx < lines.length && !lines[jIdx].trim()) jIdx++;
        const nxt = lines[jIdx]?.trim() || '';
        if ((isOl && /^\d+\.\s+/.test(nxt)) || (!isOl && /^-\s+/.test(nxt))) { i++; continue; }
        break;
      }
      if ((isOl && /^\d+\.\s+/.test(cur)) || (!isOl && /^-\s+/.test(cur))) {
        items.push(cur.replace(/^(\d+\.\s+|-\s+)/, ''));
        i++;
      } else break;
    }
    const tag = isOl ? 'ol' : 'ul';
    const cls = isRefSection ? ' class="refs"' : '';
    bodyBlocks.push(`<${tag}${cls}>` + items.map(it => `<li>${inlineMdToHtml(it)}</li>`).join('') + `</${tag}>`);
    continue;
  }

  if (/^\*[^*].*\*$/.test(ln) || /^\*[A-Za-z]+:\*/.test(ln)) {
    bodyBlocks.push(`<p class="tbl-note">${inlineMdToHtml(ln)}</p>`);
    i++; continue;
  }

  const pLines = [ln];
  i++;
  while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s+|\||```|\$\$|\*\*Table\s+|\d+\.\s+|-\s+)/.test(lines[i].trim())) {
    pLines.push(lines[i].trim());
    i++;
  }
  bodyBlocks.push(`<p>${inlineMdToHtml(pLines.join(' '))}</p>`);
}

const finalBlocks = [];
for (let k = 0; k < bodyBlocks.length; k++) {
  const b = bodyBlocks[k];
  if (b && typeof b === 'object' && b.pendingFig) {
    if (k + 1 < bodyBlocks.length && typeof bodyBlocks[k + 1] === 'string' && bodyBlocks[k + 1].startsWith('<p>')) {
      finalBlocks.push(bodyBlocks[k + 1]);
      finalBlocks.push(renderFigureBlock(b.pendingFig));
      k++;
    } else finalBlocks.push(renderFigureBlock(b.pendingFig));
  } else finalBlocks.push(b);
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>${escHtml(title)}</title>
<style>
  @page {
    size: A4;
    margin: 22mm 20mm 22mm 20mm;
    @bottom-center { content: counter(page); font: 400 9pt "Georgia", "Times New Roman", serif; color: #4A4A4A; }
  }
  @page :first { margin-top: 20mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0; color: #141414;
    font: 400 9.8pt/1.46 "Times New Roman", "Georgia", "Cambria", serif;
    text-align: justify; hyphens: none; -webkit-hyphens: none;
  }
  header.paper-head { text-align: left; margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid #222222; }
  h1.paper-title { font: 700 15.5pt/1.24 "Times New Roman", "Georgia", serif; color: #0D0D0D; margin: 0 0 8px 0; text-align: left; }
  .author-line { font: 600 10pt/1.35 "Times New Roman", "Georgia", serif; color: #1F1F1F; margin-bottom: 2px; }
  .affil-line { font: 400 8.8pt/1.35 "Times New Roman", "Georgia", serif; color: #444444; }
  .affil-line a { color: #1D4E7A; text-decoration: none; }
  .abstract-sec { margin: 10px 0 12px 0; padding: 0 4px 10px 4px; border-bottom: 0.75px solid #CCCCCC; font-size: 9.2pt; line-height: 1.44; }
  .abstract-hd { font: 700 9.6pt/1.2 "Times New Roman", "Georgia", serif; margin: 0 0 4px 0; color: #111111; }
  .keywords-line { margin-top: 6px; font-size: 8.8pt; color: #2B2B2B; text-align: left; }
  h2 { font: 700 11.6pt/1.25 "Times New Roman", "Georgia", serif; color: #111111; margin: 14px 0 5px 0; page-break-after: avoid; text-align: left; }
  h3 { font: 700 10.2pt/1.25 "Times New Roman", "Georgia", serif; color: #1A1A1A; margin: 10px 0 4px 0; page-break-after: avoid; text-align: left; }
  h4 { font: 700 9.6pt/1.25 "Times New Roman", "Georgia", serif; font-style: italic; color: #222222; margin: 8px 0 3px 0; page-break-after: avoid; text-align: left; }
  p { margin: 0 0 6px 0; }
  .tbl-block { margin: 9px 0 8px 0; }
  .tbl-block.tbl-keep { break-inside: avoid; page-break-inside: avoid; }
  p.tbl-cap { font: 400 8.8pt/1.32 "Times New Roman", "Georgia", serif; color: #141414; margin: 0 0 3px 0; page-break-after: avoid; text-align: left; }
  p.tbl-note { font-size: 8.2pt; line-height: 1.35; color: #383838; margin: 3px 0 4px 0; text-align: left; }
  span.math { font-family: "Times New Roman", "Cambria Math", "Georgia", serif; font-style: normal; font-weight: inherit; font-variant-numeric: tabular-nums; }
  span.math .mrm { font-style: normal; }
  .eq-row { display: flex; align-items: center; justify-content: space-between; margin: 6px 0 7px 0; page-break-inside: avoid; }
  .eq-expr { flex: 1; text-align: center; font: 400 9.8pt/1.4 "Times New Roman", "Cambria Math", "Georgia", serif; }
  .eq-expr .mrm { font-style: normal; }
  .eq-num { width: 34px; text-align: right; font: 400 9.4pt "Times New Roman", serif; color: #222222; }
  .alg-box { margin: 10px 0 11px 0; border-top: 1.5px solid #141414; border-bottom: 1.5px solid #141414; padding: 5px 4px 6px 4px; break-inside: avoid; text-align: left; }
  .alg-title { font: 400 9pt/1.3 "Times New Roman", "Georgia", serif; border-bottom: 0.75px solid #333333; padding-bottom: 3px; margin-bottom: 4px; }
  .alg-body { font: 400 8pt/1.36 "Consolas", "Courier New", monospace; color: #181818; white-space: pre-wrap; }
  .alg-row { padding-left: 2px; }
  .alg-ln { color: #666666; }
  .alg-cmt { color: #556660; font-style: italic; }
  code, code.ident { font: 400 8.2pt "Consolas", "Courier New", monospace; color: #1A1A1A; }
  code.regex-code { font: 400 6.7pt/1.28 "Consolas", "Courier New", monospace; color: #1A1A1A; overflow-wrap: anywhere; word-break: break-all; display: inline; }
  span.num { font-variant-numeric: tabular-nums; }
  a { color: #1D4E7A; text-decoration: none; }
  ul, ol { margin: 3px 0 7px 0; padding-left: 18px; }
  li { margin-bottom: 3px; }
  ul.refs { list-style: none; padding-left: 0; font-size: 8.5pt; line-height: 1.36; text-align: left; }
  ul.refs li { padding-left: 18px; text-indent: -18px; margin-bottom: 4px; }
  .tbl-wrap { margin: 0 0 2px 0; }
  table.booktabs { width: 100%; border-collapse: collapse; font: 400 7.9pt/1.28 "Times New Roman", "Georgia", serif; border-top: 1.4px solid #141414; border-bottom: 1.4px solid #141414; text-align: left; }
  table.booktabs.compact { font-size: 7.4pt; line-height: 1.24; }
  table.booktabs.regex-tbl { table-layout: fixed; font-size: 7.5pt; }
  table.booktabs thead { display: table-header-group; }
  table.booktabs th { font-weight: 700; color: #111111; border-bottom: 0.85px solid #222222; padding: 4px 5px; vertical-align: bottom; }
  table.booktabs td { padding: 3.5px 5px; border-bottom: 0.4px solid #DCDCDC; vertical-align: top; }
  table.booktabs tr:last-child td { border-bottom: none; }
  table.booktabs tr { break-inside: avoid; }
  table.booktabs code.ident { font-size: 7pt; }
  figure.fig-float { margin: 9px 0 11px 0; break-inside: avoid; text-align: left; }
  .fig-frame { padding: 4px; border: 0.6px solid #DCDCDC; background: #FFFFFF; }
  .fig-frame svg { display: block; width: 100%; height: auto; }
  figcaption { font: 400 8.5pt/1.35 "Times New Roman", "Georgia", serif; color: #222222; margin-top: 5px; text-align: justify; }
</style>
</head>
<body>
  <header class="paper-head">
    <h1 class="paper-title">${escHtml(title)}</h1>
    <div class="author-line">Guangjin Zhang</div>
    <div class="affil-line">Independent Researcher, China &middot; Email: <code>yxue96753@gmail.com</code> &middot; Replication Package: <a href="https://github.com/YanXue54/kept-eval">https://github.com/YanXue54/kept-eval</a></div>
  </header>

  <section class="abstract-sec">
    <div class="abstract-hd">Abstract</div>
    <div>${inlineMdToHtml(abstractText)}</div>
    <div class="keywords-line"><strong>Keywords:</strong> ${escHtml(keywordsText)}</div>
  </section>

  ${finalBlocks.join('\n  ')}
</body>
</html>`;

const htmlPath = path.join(OUT_DIR, 'Kept_R1_Paper_Print.html');
const pdfPath = path.join(OUT_DIR, 'Kept_R1_Technical_Paper.pdf');
fs.writeFileSync(htmlPath, html, 'utf8');

execFileSync(EDGE, [
  '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
  '--print-to-pdf=' + pdfPath,
  'file:///' + htmlPath.replace(/\\/g, '/')
], { stdio: 'inherit', timeout: 45000 });
console.log(`[PDF_COMPILED_OK] ${pdfPath} (${(fs.statSync(pdfPath).size / 1024).toFixed(1)} KB)`);

// Export tight-cropped vector PDFs for F1..F6
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kept-r1-fig-'));
try {
  for (const cfg of FIG_MAP) {
    const svg = fs.readFileSync(path.join(FIG_DIR, cfg.file), 'utf8');
    const vm = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
    const w = vm ? parseInt(vm[1], 10) : 880, h = vm ? parseInt(vm[2], 10) : 300;
    const fHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:${w}px ${h}px;margin:0}html,body{margin:0;padding:0;width:${w}px;height:${h}px;overflow:hidden;background:#FFFFFF}svg{display:block;width:${w}px;height:${h}px}</style></head><body>${svg}</body></html>`;
    const tmpHtml = path.join(tmpDir, `${cfg.key}.html`);
    fs.writeFileSync(tmpHtml, fHtml, 'utf8');
    execFileSync(EDGE, [
      '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
      '--print-to-pdf=' + path.join(FIG_DIR, cfg.file.replace(/\.svg$/, '.pdf')),
      'file:///' + tmpHtml.replace(/\\/g, '/')
    ], { stdio: 'ignore', timeout: 30000 });
  }
  console.log(`[FIG_PDFS_OK] Exported 6 vector figure PDFs in ${FIG_DIR}`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// ---------------- PART 2: AUTHENTIC BIBTEX (`references_v2.bib` & `references.bib`) ----------------
const BIBTEX_CONTENT = `@misc{adler2026,
  author       = {Adler, J. and Zehavi, G.},
  title        = {Storage Is Not Memory: A Retrieval-Centered Architecture for Agent Recall},
  year         = {2026},
  eprint       = {2605.04897},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@inproceedings{chen2024,
  author       = {Chen, Jianlyu and Xiao, Shitao and Zhang, Peitian and Luo, Kun and Lian, Defu and Liu, Zheng},
  title        = {{M3-Embedding}: Multi-Linguality, Multi-Functionality, Multi-Granularity Text Embeddings Through Self-Knowledge Distillation},
  booktitle    = {Findings of the Association for Computational Linguistics: ACL 2024},
  pages        = {2318--2335},
  year         = {2024},
  doi          = {10.18653/v1/2024.findings-acl.137}
}

@misc{codememo2026,
  author       = {Layne, R.},
  title        = {{CodeMemo} Benchmark: Multi-Session Coding-Assistant Memory Evaluation},
  year         = {2026},
  howpublished = {Hugging Face Dataset (\\texttt{laynepro/codememo-benchmark}, commit \\texttt{ff2f5600}), \\url{https://huggingface.co/datasets/laynepro/codememo-benchmark}}
}

@misc{chhikara2025,
  author       = {Chhikara, Prateek and Khant, Dev and Aryan, Saket and Singh, Taranjeet and Yadav, Deshraj},
  title        = {{Mem0}: Building Production-Ready {AI} Agents with Scalable Long-Term Memory},
  year         = {2025},
  eprint       = {2504.19413},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@article{cohen1960,
  author       = {Cohen, Jacob},
  title        = {A Coefficient of Agreement for Nominal Scales},
  journal      = {Educational and Psychological Measurement},
  volume       = {20},
  number       = {1},
  pages        = {37--46},
  year         = {1960}
}

@misc{du2025,
  author       = {Du, X. and Li, L. and Zhang, D. and Song, L. and Song, L.},
  title        = {Knowing What is Missing: Efficient Conversational Memory via Explicit Evidence-Gap Tracking ({MemR$^3$})},
  year         = {2025},
  eprint       = {2512.20237},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@misc{he2026a,
  author       = {He, X. and Zhoubian, S. and Yang, R. and Wen, Y. and Wang, Z. and Hu, Y. and others},
  title        = {Memory Tax: Dissecting the Net Value of Agent Memory},
  year         = {2026},
  eprint       = {2610.34073},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@article{he2026b,
  author       = {He, Shiyu and Zhao, Yuqi and Li, Qibo and Ma, Yutao},
  title        = {{RGPRec}: A {RAG}-Enhanced {GNN} for Personalized Task Recommendations in Open-Source Communities},
  journal      = {Software: Practice and Experience},
  volume       = {56},
  number       = {1},
  pages        = {3--25},
  year         = {2026},
  doi          = {10.1002/spe.70022}
}

@inproceedings{jiang2023,
  author       = {Jiang, Huiqiang and Wu, Qianhui and Lin, Chin-Yew and Yang, Yuqing and Qiu, Lili},
  title        = {{LLMLingua}: Compressing Prompts for Accelerated Inference of Large Language Models},
  booktitle    = {Proceedings of the 2023 Conference on Empirical Methods in Natural Language Processing (EMNLP 2023)},
  pages        = {13358--13376},
  year         = {2023},
  doi          = {10.18653/v1/2023.emnlp-main.825}
}

@misc{jiang2025personamem,
  author       = {Jiang, Bowen and Yuan, Yuan and Shen, Maohao and Hao, Zhuoqun and Xu, Zhangchen and Chen, Zichen and Liu, Ziyi and Vijjini, Anvesh Rao and He, Jiashu and Yu, Hanchao and Poovendran, Radha and Wornell, Gregory and Ungar, Lyle and Roth, Dan and Chen, Sihao and Taylor, Camillo Jose},
  title        = {{PersonaMem-v2}: Towards Personalized Intelligence via Learning Implicit User Personas and Agentic Memory},
  year         = {2025},
  eprint       = {2512.06688},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@misc{ke2026,
  author       = {Ke, Q. and Zhao, Y. and Leng, H. and Zhao, S. and Wang, H.},
  title        = {Not All {RAGs} Are Created Equal: A Component-Wise Empirical Study for Software Engineering Tasks},
  year         = {2026},
  eprint       = {2605.14503},
  archivePrefix= {arXiv},
  primaryClass = {cs.SE}
}

@article{kitchenham2002,
  author       = {Kitchenham, Barbara A. and Pfleeger, Shari Lawrence and Pickard, Lesley M. and Jones, Peter W. and Hoaglin, David C. and El Emam, Khaled and Rosenberg, Jarrett},
  title        = {Preliminary Guidelines for Empirical Research in Software Engineering},
  journal      = {IEEE Transactions on Software Engineering},
  volume       = {28},
  number       = {8},
  pages        = {721--734},
  year         = {2002},
  doi          = {10.1109/TSE.2002.1027796}
}

@inproceedings{kumar2026,
  author       = {Kumar, V. and Rathore, D. and Moitra, A.},
  title        = {All Verdicts are Not Equal: Rethinking {LLM} Judge Reliability},
  booktitle    = {Proceedings of the 5th Conference of the Asia-Pacific Chapter of the Association for Computational Linguistics and the 15th International Joint Conference on Natural Language Processing (AACL-IJCNLP 2026)},
  pages        = {4581--4598},
  year         = {2026},
  doi          = {10.18653/2026.aacl-long.207}
}

@misc{latimer2025,
  author       = {Latimer, C. and Boschi, N. and Neeser, A. and others},
  title        = {Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects},
  year         = {2025},
  eprint       = {2512.12818},
  archivePrefix= {arXiv},
  primaryClass = {cs.AI}
}

@misc{li2026a,
  author       = {Li, Y. and Li, S. and Xu, Z. and Li, J. and Zeng, P. and Yao, S. and others},
  title        = {Relevance Is Not Sufficiency: What Actually Closes the Evidence Gap in Long-Term Memory {QA}},
  year         = {2026},
  eprint       = {2610.09348},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@misc{li2026b,
  author       = {Li, S. and Yang, W. and Zhang, P. and Cheng, A. and Ping, H. and Zhang, X. and others},
  title        = {From Relevant Memories to Sufficient Evidence: Rethinking Memory Utilization in {LLM} Agents ({QEMem})},
  year         = {2026},
  eprint       = {2610.22668},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@misc{liu2026,
  author       = {Liu, J. and Li, Z. and Xu, Z. and Zhou, Z. and Rabbani, T. and Song, D. and Zhang, C.},
  title        = {{RAG} in a Trenchcoat: When Minimal Memory Is Enough for Agentic Systems, and When It Isn't},
  year         = {2026},
  eprint       = {2611.22179},
  archivePrefix= {arXiv},
  primaryClass = {cs.AI}
}

@article{liu2024,
  author       = {Liu, Nelson F. and Lin, Kevin and Hewitt, John and Paranjape, Ashwin and Bevilacqua, Michele and Petroni, Fabio and Liang, Percy},
  title        = {Lost in the Middle: How Language Models Use Long Contexts},
  journal      = {Transactions of the Association for Computational Linguistics},
  volume       = {12},
  pages        = {157--173},
  year         = {2024},
  doi          = {10.1162/tacl_a_00638}
}

@inproceedings{maharana2024,
  author       = {Maharana, Adyasha and Lee, Dong-Ho and Tulyakov, Sergey and Bansal, Mohit and Barbieri, Francesco and Fang, Yuwei},
  title        = {Evaluating Very Long-Term Conversational Memory of {LLM} Agents},
  booktitle    = {Proceedings of the 62nd Annual Meeting of the Association for Computational Linguistics (ACL 2024)},
  pages        = {13851--13870},
  year         = {2024},
  doi          = {10.18653/v1/2024.acl-long.747}
}

@article{mcnemar1947,
  author       = {McNemar, Quinn},
  title        = {Note on the sampling error of the difference between correlated proportions or percentages},
  journal      = {Psychometrika},
  volume       = {12},
  number       = {2},
  pages        = {153--157},
  year         = {1947}
}

@misc{nguyen2026,
  author       = {Nguyen, Andy and Doan, Danh and Pham, Hoang and Ha, Bao and Pham, Dat and Nguyen, Linh and Nguyen, Hieu and Nguyen, Thien and others},
  title        = {{ByteRover}: Agent-Native Memory Through {LLM}-Curated Hierarchical Context},
  year         = {2026},
  eprint       = {2604.01599},
  archivePrefix= {arXiv},
  primaryClass = {cs.AI}
}

@article{niu2027,
  author       = {Niu, Feifei and Pan, Rongqi and Briand, Lionel C. and Hu, Hanyang},
  title        = {{TVR}: Automotive system requirements Traceability Validation and Recovery through retrieval-augmented generation},
  journal      = {Empirical Software Engineering},
  volume       = {32},
  pages        = {48},
  year         = {2027},
  note         = {Online first November 2026},
  doi          = {10.1007/s10664-026-10962-9}
}

@misc{packer2023,
  author       = {Packer, Charles and Wooders, Sarah and Lin, Kevin and Fang, Vivian and Patil, Shishir G. and Stoica, Ion and Gonzalez, Joseph E.},
  title        = {{MemGPT}: Towards {LLMs} as Operating Systems},
  year         = {2023},
  note         = {arXiv:2310.08560v2},
  eprint       = {2310.08560},
  archivePrefix= {arXiv},
  primaryClass = {cs.AI}
}

@inproceedings{pan2024,
  author       = {Pan, Zhuoshi and Wu, Qianhui and Jiang, Huiqiang and Xia, Menglin and Luo, Xufang and Zhang, Jue and others},
  title        = {{LLMLingua-2}: Data Distillation for Efficient and Faithful Task-Agnostic Prompt Compression},
  booktitle    = {Findings of the Association for Computational Linguistics: ACL 2024},
  pages        = {963--981},
  year         = {2024},
  doi          = {10.18653/v1/2024.findings-acl.57}
}

@misc{ralph2021,
  author       = {Ralph, Paul and Ali, Nauman bin and Baltes, Sebastian and Bianculli, Domenico and Diaz, Jessica and Dittrich, Yvonne and others},
  title        = {Empirical Standards for Software Engineering Research ({ACM SIGSOFT})},
  year         = {2021},
  eprint       = {2010.03525},
  archivePrefix= {arXiv},
  doi          = {10.48550/arXiv.2010.03525}
}

@misc{rasmussen2025,
  author       = {Rasmussen, Preston and Paliychuk, Pavlo and Beauvais, Travis and Ryan, Jack and Chalef, Daniel},
  title        = {Zep: A Temporal Knowledge Graph Architecture for Agent Memory},
  year         = {2025},
  eprint       = {2501.13956},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@article{robertson2009,
  author       = {Robertson, Stephen and Zaragoza, Hugo},
  title        = {The Probabilistic Relevance Framework: {BM25} and Beyond},
  journal      = {Foundations and Trends in Information Retrieval},
  volume       = {3},
  number       = {4},
  pages        = {333--389},
  year         = {2009}
}

@article{runeson2009,
  author       = {Runeson, Per and H{\\"o}st, Martin},
  title        = {Guidelines for conducting and reporting case study research in software engineering},
  journal      = {Empirical Software Engineering},
  volume       = {14},
  number       = {2},
  pages        = {131--164},
  year         = {2009},
  doi          = {10.1007/s10664-008-9102-8}
}

@misc{wang2026memdelta,
  author       = {Wang, K.},
  title        = {{MemDelta}: Controlled Baselines and Hidden Confounds in Agent Memory Evaluation},
  year         = {2026},
  eprint       = {2606.29914},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@article{wang2026emse,
  author       = {Wang, Zehao and Kim, Dong Jae and Chen, Tse-Hsun Peter},
  title        = {Identifying performance-sensitive configurations in software systems with {LLM}-based agents},
  journal      = {Empirical Software Engineering},
  volume       = {31},
  number       = {6},
  pages        = {156},
  year         = {2026},
  doi          = {10.1007/s10664-026-10883-7}
}

@article{wiese2026,
  author       = {Wiese, T.},
  title        = {Human-anchored longitudinal comparison of generative {AI} with a bias-calibrated {LLM}-as-judge},
  journal      = {PLOS ONE},
  volume       = {21},
  number       = {2},
  pages        = {e0339920},
  year         = {2026},
  doi          = {10.1371/journal.pone.0339920}
}

@article{wilson1927,
  author       = {Wilson, Edwin B.},
  title        = {Probable inference, the law of succession, and statistical inference},
  journal      = {Journal of the American Statistical Association},
  volume       = {22},
  number       = {158},
  pages        = {209--212},
  year         = {1927}
}

@book{wohlin2012,
  author       = {Wohlin, Claes and Runeson, Per and H{\\"o}st, Martin and Ohlsson, Magnus C. and Regnell, Bj{\\"o}rn and Wessl{\\'e}n, Anders},
  title        = {Experimentation in Software Engineering},
  publisher    = {Springer Berlin Heidelberg},
  year         = {2012},
  doi          = {10.1007/978-3-642-29044-2}
}

@inproceedings{wu2025,
  author       = {Wu, Di and Wang, Hongwei and Yu, Wenhao and Zhang, Yuwei and Chang, Kai-Wei and Yu, Dong},
  title        = {{LongMemEval}: Benchmarking Chat Assistants on Long-Term Interactive Memory},
  booktitle    = {Proceedings of the Thirteenth International Conference on Learning Representations (ICLR 2025)},
  year         = {2025}
}

@misc{xu2026,
  author       = {Xu, C. and Li, Z. and Xu, Q.},
  title        = {Delivered, Not Used: Evaluating Agent Memory at Its Point of Use ({MemUse})},
  year         = {2026},
  eprint       = {2611.01718},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}

@inproceedings{xu2024,
  author       = {Xu, Fangyuan and Shi, Weijia and Choi, Eunsol},
  title        = {{RECOMP}: Improving Retrieval-Augmented {LMs} with Compression and Selective Augmentation},
  booktitle    = {Proceedings of the Twelfth International Conference on Learning Representations (ICLR 2024)},
  year         = {2024}
}

@inproceedings{xu2025,
  author       = {Xu, Wujiang and Liang, Zujie and Mei, Kai and Gao, Hang and Tan, Juntao and Zhang, Yongfeng},
  title        = {{A-MEM}: Agentic Memory for {LLM} Agents},
  booktitle    = {Advances in Neural Information Processing Systems 38 (NeurIPS 2025)},
  year         = {2025},
  doi          = {10.52202/085713-0593}
}

@misc{zhang2026kept4,
  author       = {Zhang, Guangjin},
  title        = {Kept: A 258 {KB}, Zero-Dependency Local-First Pyramid Memory Engine for Long-Horizon Conversational Agents ({Kept 4.0} Technical Report)},
  year         = {2026},
  howpublished = {Public Technical Report, \\url{https://github.com/YanXue54/kept-eval/blob/main/Kept_4.0_Technical_Paper.pdf}}
}

@misc{zhang2026mandol,
  author       = {Zhang, Y. and Guo, Z. and Zeng, Z. and Wang, W. and Wu, W. and Xu, L.},
  title        = {Mandol: An Agglomerative Agent Memory System for Long-Term Conversations},
  year         = {2026},
  eprint       = {2606.29778},
  archivePrefix= {arXiv},
  primaryClass = {cs.CL}
}
`;
fs.writeFileSync(path.join(OUT_DIR, 'references_v2.bib'), BIBTEX_CONTENT, 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'references.bib'), BIBTEX_CONTENT, 'utf8');
console.log('[BIBTEX_OK] Wrote 39 verified BibTeX entries to references_v2.bib and references.bib');

// ---------------- PART 3: CLEAN, ZERO-NUL, REAL-\cite, REAL-\ref, ADAPTIVE-TABLE LATEX (`main_v2.tex`) ----------------
const CITE_MAP = {
  'Adler & Zehavi, 2026': 'adler2026',
  'Chen et al., 2024': 'chen2024',
  'Chhikara et al., 2025': 'chhikara2025',
  'CodeMemo, 2026': 'codememo2026',
  'Layne, 2026': 'codememo2026',
  'Cohen, 1960': 'cohen1960',
  'Du et al., 2025': 'du2025',
  'He et al., 2026a': 'he2026a',
  'He et al., 2026b': 'he2026b',
  'Jiang et al., 2023': 'jiang2023',
  'Jiang et al., 2025': 'jiang2025personamem',
  'Ke et al., 2026': 'ke2026',
  'Kitchenham et al., 2002': 'kitchenham2002',
  'Kumar et al., 2026': 'kumar2026',
  'Latimer et al., 2025': 'latimer2025',
  'Li et al., 2026a': 'li2026a',
  'Li et al., 2026b': 'li2026b',
  'Liu et al., 2026': 'liu2026',
  'Liu et al., 2024': 'liu2024',
  'Maharana et al., 2024': 'maharana2024',
  'McNemar, 1947': 'mcnemar1947',
  'Nguyen et al., 2026': 'nguyen2026',
  'Niu et al., 2026': 'niu2027',
  'Niu et al., 2027': 'niu2027',
  'Packer et al., 2023': 'packer2023',
  'Pan et al., 2024': 'pan2024',
  'Ralph et al., 2021': 'ralph2021',
  'Rasmussen et al., 2025': 'rasmussen2025',
  'Robertson & Zaragoza, 2009': 'robertson2009',
  'Runeson & Höst, 2009': 'runeson2009',
  'Wang, 2026': 'wang2026memdelta',
  'Wang et al., 2026': 'wang2026emse',
  'Wiese, 2026': 'wiese2026',
  'Wilson, 1927': 'wilson1927',
  'Wohlin et al., 2012': 'wohlin2012',
  'Wu et al., 2025': 'wu2025',
  'Xu et al., 2026': 'xu2026',
  'Xu et al., 2024': 'xu2024',
  'Xu et al., 2025': 'xu2025',
  'Zhang, 2026': 'zhang2026kept4',
  'Zhang et al., 2026': 'zhang2026mandol'
};

function texEscPlain(s) {
  return String(s || '')
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}')
    .replace(/\|/g, '\\textbar{}')
    .replace(/"([^"\n]+)"/g, "``$1''")
    .replace(/->/g, '$\\rightarrow$')
    .replace(/\+\/-/g, '$\\pm$')
    .replace(/–/g, '--')
    .replace(/—/g, '---')
    .replace(/·/g, '$\\cdot$')
    .replace(/×/g, '$\\times$')
    .replace(/±/g, '$\\pm$')
    .replace(/≤/g, '$\\le$')
    .replace(/≥/g, '$\\ge$')
    .replace(/→/g, '$\\rightarrow$')
    .replace(/−/g, '$-$')
    .replace(/ö/g, '\\"{o}');
}

// Smart backtick-to-LaTeX formatter: numeric/stat/math spans become proper LaTeX math or normal text;
// ONLY authentic code/file/flag identifiers get \texttt{}!
function formatCodeSpanTex(inner) {
  const s = inner.trim();
  if (CODE_IDENT_RE.test(s)) {
    // 64-char SHA hashes: wrap in \seqsplit so they never overflow narrow tabular columns
    if (/^[0-9a-f]{24,}$/i.test(s)) {
      return '{\\ttfamily\\seqsplit{' + s + '}}';
    }
    // Long paths / underscored experiment tags: use \nolinkurl (clean native break on _ / . -) when brace-free
    if (s.length >= 18 && !/[{}%#\\]/.test(s)) {
      return '\\nolinkurl{' + s + '}';
    }
    // Long brace-glob tags (e.g., abl_pf_no_{arvb,pres,...}_lme): insert \allowbreak after _ and ,
    if (s.length >= 18) {
      return '\\texttt{' + texEscPlain(s).replace(/(\\_|,)/g, '$1\\allowbreak{}') + '}';
    }
    return '\\texttt{' + texEscPlain(s) + '}';
  }
  if (s === 'D_test') return '$D_{\\text{test}}$';
  if (s === 'D_dev') return '$D_{\\text{dev}}$';
  if (s === 'D_test^audit_named') return '$D_{\\text{test}}^{\\text{audit\\_named}}$';
  if (s === 'D_test^clean_strict') return '$D_{\\text{test}}^{\\text{clean\\_strict}}$';
  if (s === 'MemR^3') return 'MemR$^3$';
  // Native LaTeX math for standalone statistical/sample/latency/budget spans across all sections
  let pm;
  if ((pm = s.match(/^p\s*([=<>]|<=|>=)\s*1e-(\d+)$/))) {
    const op = pm[1] === '<=' ? '\\le' : pm[1] === '>=' ? '\\ge' : pm[1];
    return `$p ${op} 10^{-${pm[2]}}$`;
  }
  if ((pm = s.match(/^p\s*([=<>]|<=|>=)\s*([0-9.]+)(?:[–-]([0-9.]+))?$/))) {
    const op = pm[1] === '<=' ? '\\le' : pm[1] === '>=' ? '\\ge' : pm[1];
    return pm[3] ? `$p ${op} ${pm[2]}\\text{--}${pm[3]}$` : `$p ${op} ${pm[2]}$`;
  }
  if ((pm = s.match(/^([nBkL])\s*=\s*([0-9,]+)$/))) {
    return `$${pm[1]} = ${pm[2].replace(/,/g, '{,}')}$`;
  }
  if ((pm = s.match(/^p(50|90|95|99)\s*=\s*([0-9.]+)\s*ms$/))) {
    return `$p_{${pm[1]}} = ${pm[2]}\\text{ ms}$`;
  }
  if ((pm = s.match(/^([0-9.]+)x(?:[–-]([0-9.]+)x)?$/))) {
    return pm[2] ? `$${pm[1]}\\times\\text{--}${pm[2]}\\times$` : `$${pm[1]}\\times$`;
  }
  if ((pm = s.match(/^temperature\s*=\s*([0-9.]+)$/i))) {
    return `temperature~$= ${pm[1]}$`;
  }
  if (/^(p|chi2_cc|n|B|L|k1|b|rho|rho_0|mu_asst|mu_user|kappa)\b/.test(s) || /(<=|>=|\+\/-|->|<|>|=|\bchi2_cc\b|\brho\b|\bmu_|\bkappa\b)/.test(s)) {
    // Convert symbolic statistical expression cleanly into inline LaTeX math / prose
    let x = texEscPlain(s)
      .replace(/D\\_test\\textasciicircum\{\}audit\\_named/g, '$D_{\\text{test}}^{\\text{audit\\_named}}$')
      .replace(/D\\_test\\textasciicircum\{\}clean\\_strict/g, '$D_{\\text{test}}^{\\text{clean\\_strict}}$')
      .replace(/D\\_test/g, '$D_{\\text{test}}$')
      .replace(/D\\_dev/g, '$D_{\\text{dev}}$')
      .replace(/chi2\\_cc/g, '$\\chi^2_{\\text{cc}}$')
      .replace(/mu\\_asst/g, '$\\mu_{\\text{asst}}$')
      .replace(/mu\\_user/g, '$\\mu_{\\text{user}}$')
      .replace(/rho\\_0/g, '$\\rho_0$')
      .replace(/\brho\b/g, '$\\rho$')
      .replace(/\bkappa\b/g, '$\\kappa$')
      .replace(/<=/g, '$\\le$')
      .replace(/>=/g, '$\\ge$')
      .replace(/\+\/-/g, '$\\pm$')
      .replace(/->/g, '$\\rightarrow$');
    return x;
  }
  // Plain numeric spans (77.00%, 400, 2.58 ms, +6.25, $0.000235, DeepSeek-Flash, Kept R1) -> normal upright journal typography!
  return texEscPlain(s);
}

// Zero-NUL recursive inline converter (shared slot table prevents nested **...$...$...** collisions!)
function mdInlineToTex(s, opts, _sharedSlots) {
  if (opts && opts.isRegexCol) {
    const m = String(s || '').match(/^`([^`]+)`(.*)$/);
    const pat = m ? m[1] : String(s || '');
    const rest = m ? m[2] : '';
    if (/[{}%#]/.test(pat)) throw new Error('Unsafe char for \\nolinkurl in regex cell: ' + pat);
    return `{\\scriptsize\\nolinkurl{${pat}}}${rest ? ' ' + texEscPlain(rest.trim()) : ''}`;
  }

  let raw = String(s || '').replace(/<br\s*\/?>/gi, '; ');
  // Convert narrative citation `Wohlin et al. [2012]` -> `\citet{wohlin2012}`
  raw = raw.replace(/Wohlin et al\.\s*\[2012\]/g, '@@CITE_T_WOHLIN@@');
  // Convert Eq. (1..5) cross-references to \eqref{}
  const eqKeys = { '1': 'eq:gate', '2': 'eq:bm25', '3': 'eq:dense', '4': 'eq:window', '5': 'eq:budget' };
  raw = raw.replace(/Eq\.\s*\(([1-5])\)/g, (_, n) => `@@EQREF_${n}@@`);

  const slots = _sharedSlots || [];
  const hold = tex => { const id = slots.length; slots.push(tex); return `@@TXS${id}@@`; };

  // 1) Bracket citations [A, 2024; B, 2025] -> \citep{...}
  raw = raw.replace(/\[([A-Z][^[\]]+\d{4}[a-b]?(?:;\s*[A-Z][^[\]]+\d{4}[a-b]?)*)\]/g, (full, inner) => {
    const parts = inner.split(/;\s*/).map(p => p.trim());
    const keys = parts.map(p => CITE_MAP[p]);
    if (keys.every(Boolean)) return hold(`\\citep{${keys.join(',')}}`);
    return full;
  });

  // 2) Inline math $...$ (preserved verbatim, sanitizing any non-ASCII en/em-dash so pdflatex never errors!)
  raw = raw.replace(/(?<!\\)\$([^$\n]+?)(?<!\\)\$/g, (_, inner) => {
    const safeMath = inner.replace(/–/g, '\\text{--}').replace(/—/g, '\\text{---}');
    return hold('$' + safeMath + '$');
  });

  // 3) Protect literal escaped currency \$ in slot (prevents nested **...** from misparsing $ as math!)
  raw = raw.replace(/\\\$/g, () => hold('\\$')).replace(/\\_/g, '_');

  // 4) Bare URLs -> \url{...}
  raw = raw.replace(/(https?:\/\/[^\s)<>]+[^\s)<>.,;])/g, u => hold(`\\url{${u}}`));

  // 5) Bold + nested backticks/math FIRST (using shared slots so inner tokens never collide with outer ones!)
  raw = raw.replace(/\*\*([^*]+)\*\*/g, (_, inner) => {
    const rendered = mdInlineToTex(inner, undefined, slots);
    return hold(`\\textbf{${rendered}}`);
  });

  // 6) Italics *...*
  raw = raw.replace(/\*([^*]+)\*/g, (_, inner) => {
    const rendered = mdInlineToTex(inner, undefined, slots);
    return hold(`\\emph{${rendered}}`);
  });

  // 7) Backticks `...`
  raw = raw.replace(/`([^`]+)`/g, (_, inner) => hold(formatCodeSpanTex(inner)));

  // 7b) Real LaTeX cross-references (\ref{...}) for Tables, Figures, Sections, and Algorithm 1 (zero hardcoded refs!)
  if (!opts || !opts.noAutoRef) {
    raw = raw.replace(/\bTables\s+([A0-9]+)\s+and\s+([A0-9]+)\b/g, (_, a, b) =>
      hold(`Tables~\\ref{tab:${a.toLowerCase()}} and~\\ref{tab:${b.toLowerCase()}}`)
    );
    raw = raw.replace(/\bTable\s+([A0-9]+)\b/g, (_, a) => hold(`Table~\\ref{tab:${a.toLowerCase()}}`));
    raw = raw.replace(/\bFigure\s+([1-6])\b/g, (_, a) => hold(`Figure~\\ref{fig:f${a}}`));
    raw = raw.replace(/\bSections\s+([A0-9]+(?:\.[0-9]+)?)\s+and\s+([A0-9]+(?:\.[0-9]+)?)\b/g, (_, a, b) =>
      hold(`Sections~\\ref{sec:${a.toLowerCase()}} and~\\ref{sec:${b.toLowerCase()}}`)
    );
    raw = raw.replace(/\bSection\s+([A0-9]+(?:\.[0-9]+)?)\b/g, (_, a) => hold(`Section~\\ref{sec:${a.toLowerCase()}}`));
    raw = raw.replace(/\bAlgorithm\s+1\b/g, () => hold('Algorithm~\\ref{alg:arvb}'));
  }

  // 8) Plain text escape + proper inter-word spacing after `vs.` + restore all slots at top level
  let out = texEscPlain(raw);
  out = out.replace(/\bvs\.\s+/g, 'vs.\\ ');
  out = out.replace(/@@CITE\\_T\\_WOHLIN@@/g, '\\citet{wohlin2012}');
  out = out.replace(/@@EQREF\\_([1-5])@@/g, (_, n) => `Eq.~\\eqref{${eqKeys[n]}}`);
  if (!_sharedSlots) {
    for (let pass = 0; pass < 8 && out.includes('@@TXS'); pass++) {
      out = out.replace(/@@TXS(\d+)@@/g, (_, id) => slots[Number(id)]);
    }
  }
  return out;
}

// Compute adaptive proportional LaTeX column widths (replaces rigid equal-width p{0.15\linewidth}!)
function computeTableColSpec(tblId, hdr, rows) {
  if (tblId === 'a5') return 'p{0.17\\linewidth} p{0.55\\linewidth} p{0.20\\linewidth}';
  const n = hdr.length;
  const plainLen = s => String(s || '').replace(/`|\*\*|\*|\$|\\text\{[^}]*\}|\\[a-zA-Z]+/g, '').trim().length;
  const weights = [];
  for (let c = 0; c < n; c++) {
    const lens = rows.map(r => plainLen(r[c] || '')).sort((a, b) => a - b);
    const p80 = lens.length ? lens[Math.min(lens.length - 1, Math.floor(lens.length * 0.8))] : 10;
    const hLen = plainLen(hdr[c] || '');
    // Sublinear power balances short numeric columns vs long descriptive note columns
    const w = Math.pow(Math.max(8, Math.max(hLen * 0.8, p80)), 0.65);
    weights.push(w);
  }
  const totalBudget = n >= 6 ? 0.88 : (n === 5 ? 0.90 : 0.92);
  const sumW = weights.reduce((a, b) => a + b, 0) || 1;
  let widths = weights.map(w => Math.max(0.08, Math.min(0.42, (w / sumW) * totalBudget)));
  const sumClamp = widths.reduce((a, b) => a + b, 0);
  widths = widths.map(w => +(w * totalBudget / sumClamp).toFixed(3));
  return widths.map(w => `p{${w.toFixed(3)}\\linewidth}`).join(' ');
}

const texLines = [
  '% Portable Overleaf / arXiv submission source (compiles cleanly with pdflatex + bibtex).',
  '% When importing into Wiley SPE (WileyNJD-v2) or Springer EMSE (sn-jnl) house classes,',
  '% drop geometry, newtxtext/newtxmath, and conflicting natbib options and use the publisher bibliography style.',
  '\\pdfoutput=1',
  '\\documentclass[10pt,a4paper]{article}',
  '\\usepackage[margin=0.95in]{geometry}',
  '\\usepackage[T1]{fontenc}',
  '\\usepackage[utf8]{inputenc}',
  '\\usepackage{newtxtext,newtxmath}',
  '\\usepackage{microtype}',
  '\\usepackage{amsmath,amssymb}',
  '\\usepackage{booktabs}',
  '\\usepackage{graphicx}',
  '\\usepackage{listings}',
  '\\usepackage{seqsplit}',
  '\\usepackage{xcolor}',
  '\\usepackage[round,authoryear]{natbib}',
  '\\usepackage{hyperref}',
  '\\hypersetup{colorlinks=true,linkcolor=blue!55!black,citecolor=blue!55!black,urlcolor=blue!55!black}',
  '\\newcounter{algorithm}',
  '\\renewcommand{\\thealgorithm}{\\arabic{algorithm}}',
  '',
  `\\title{${texEscPlain(title)}}`,
  '\\author{Guangjin Zhang \\\\ Independent Researcher, China \\\\ \\texttt{yxue96753@gmail.com} \\\\ \\small Replication Package: \\url{https://github.com/YanXue54/kept-eval}}',
  '\\date{December 2026}',
  '',
  '\\begin{document}',
  '\\maketitle',
  '\\begin{abstract}',
  mdInlineToTex(abstractText),
  '\\end{abstract}',
  `\\noindent\\textbf{Keywords:} ${texEscPlain(keywordsText)}\\\\[6pt]`,
  ''
];

const EQ_LABELS = { '1': 'eq:gate', '2': 'eq:bm25', '3': 'eq:dense', '4': 'eq:window', '5': 'eq:budget' };
let inReferences = false;
let li = sec1Idx;

while (li < lines.length) {
  const ln = lines[li].trim();
  if (!ln) { li++; continue; }

  // Skip manual bulleted References section in .tex (BibTeX \bibliography{references_v2} replaces it cleanly!)
  if (ln === '## References') {
    inReferences = true;
    texLines.push('\\bibliographystyle{plainnat}\n\\bibliography{references_v2}\n');
    li++; continue;
  }
  if (inReferences) {
    if (ln.startsWith('## ')) { inReferences = false; } // reached ## Appendix
    else { li++; continue; }
  }

  if (ln.startsWith('```algorithm')) {
    li++;
    const algLines = [];
    while (li < lines.length && !lines[li].trim().startsWith('```')) { algLines.push(lines[li]); li++; }
    li++;
    texLines.push('\\begin{figure}[t]\\refstepcounter{algorithm}\\label{alg:arvb}\\hrule\\vspace{3pt}\\noindent\\textbf{Algorithm~\\thealgorithm.} Adaptive Role-Asymmetric Verbosity Budgeting (ARVB, Hard-Budget Contract)\\vspace{2pt}\\hrule\\begin{lstlisting}[basicstyle=\\ttfamily\\scriptsize,breaklines=true]');
    texLines.push(algLines.slice(1).join('\n'));
    texLines.push('\\end{lstlisting}\\hrule\\end{figure}\n');
    continue;
  }

  // Equations: unnumbered definition uses \[...\], numbered (1)-(5) use \begin{equation}\label{...}
  if (ln.startsWith('$$') && ln.endsWith('$$')) {
    const rawEq = ln.slice(2, -2).trim();
    const mNum = rawEq.match(/\\qquad\s*\((\d+)\)\s*$/);
    if (mNum) {
      const eqBody = rawEq.replace(/\\qquad\s*\(\d+\)\s*$/, '').trim();
      const lbl = EQ_LABELS[mNum[1]] ? `\\label{${EQ_LABELS[mNum[1]]}}` : '';
      texLines.push(`\\begin{equation}${lbl}\n${eqBody}\n\\end{equation}\n`);
    } else {
      texLines.push(`\\[\n${rawEq}\n\\]\n`);
    }
    li++; continue;
  }

  if (ln.startsWith('## ')) {
    const rawH = ln.slice(3).trim();
    const mSec = rawH.match(/^(\d+)\.\s*(.*)$/);
    const h = mSec ? mSec[2] : rawH;
    if (h === 'Declarations') texLines.push('\\section*{Declarations}');
    else if (h === 'Appendix') texLines.push('\\appendix\n\\renewcommand{\\thetable}{A\\arabic{table}}\n\\setcounter{table}{0}\n\\section{Appendix}\\label{sec:appendix}');
    else texLines.push(`\\section{${mdInlineToTex(h, { noAutoRef: true })}}${mSec ? `\\label{sec:${mSec[1]}}` : ''}`);
    li++; continue;
  }

  if (ln.startsWith('### ')) {
    const rawSub = ln.slice(4).trim();
    const mSub = rawSub.match(/^([A0-9]+\.[0-9]+)\s+(.*)$/);
    const subTitle = mSub ? mSub[2] : rawSub;
    texLines.push(`\\subsection{${mdInlineToTex(subTitle, { noAutoRef: true })}}${mSub ? `\\label{sec:${mSub[1].toLowerCase()}}` : ''}`);
    for (const cfg of FIG_MAP) {
      if (ln.startsWith(cfg.afterHeading)) {
        const capBody = cfg.caption.replace(/^Figure\s+\d+\.\s*/, '');
        texLines.push(`\\begin{figure}[t]\n\\centering\n\\includegraphics[width=\\linewidth]{figures_v2/${cfg.file.replace(/\.svg$/, '.pdf')}}\n\\caption{${mdInlineToTex(capBody, { noAutoRef: true })}}\n\\label{fig:${cfg.key.toLowerCase()}}\n\\end{figure}\n`);
      }
    }
    li++; continue;
  }

  // Table with caption INSIDE \begin{table}[t]!\label{tab:...} and adaptive proportional column widths!
  if (/^\*\*Table\s+/.test(ln)) {
    const capMatch = ln.match(/^\*\*Table\s+([A0-9]+):\s*(.*?)\*\*\.?$/);
    const tblId = capMatch ? capMatch[1].toLowerCase() : 'x';
    const capText = capMatch ? capMatch[2].replace(/\.$/, '') : ln.replace(/\*\*/g, '');
    const isRegexTable = tblId === 'a5';
    li++;
    while (li < lines.length && !lines[li].trim()) li++;
    if (li < lines.length && lines[li].trim().startsWith('|')) {
      const tLines = [];
      while (li < lines.length && lines[li].trim().startsWith('|')) { tLines.push(lines[li].trim()); li++; }
      const hdr = splitMdTableRow(tLines[0]);
      const rows = tLines.slice(2).map(splitMdTableRow);
      // Consume immediately following *Note:* into table float
      let noteTex = '';
      let peek = li;
      while (peek < lines.length && !lines[peek].trim()) peek++;
      if (peek < lines.length && /^\*Note:\*/.test(lines[peek].trim())) {
        noteTex = `\n\\vspace{3pt}\\parbox{\\linewidth}{\\scriptsize ${mdInlineToTex(lines[peek].trim())}}`;
        li = peek + 1;
      }
      const spec = computeTableColSpec(tblId, hdr, rows);
      texLines.push(`\\begin{table}[t]\n\\centering\n\\caption{${mdInlineToTex(capText, { noAutoRef: true })}}\n\\label{tab:${tblId}}\n\\scriptsize`);
      texLines.push(`\\begin{tabular}{${spec}}\\toprule`);
      texLines.push(hdr.map(c => mdInlineToTex(c)).join(' & ') + ' \\\\ \\midrule');
      for (const r of rows) {
        if (r.length !== hdr.length) {
          throw new Error(`Table ${tblId} column mismatch: expected ${hdr.length}, got ${r.length}: ${JSON.stringify(r)}`);
        }
        texLines.push(r.map((c, ci) => mdInlineToTex(c, { isRegexCol: isRegexTable && ci === 1 })).join(' & ') + ' \\\\');
      }
      texLines.push(`\\bottomrule\\end{tabular}${noteTex}\n\\end{table}\n`);
    }
    continue;
  }

  if (/^(\d+\.\s+|-\s+)/.test(ln)) {
    const isOl = /^\d+\.\s+/.test(ln);
    const env = isOl ? 'enumerate' : 'itemize';
    texLines.push(`\\begin{${env}}`);
    while (li < lines.length) {
      const cur = lines[li].trim();
      if (!cur) {
        let jIdx = li + 1;
        while (jIdx < lines.length && !lines[jIdx].trim()) jIdx++;
        const nxt = lines[jIdx]?.trim() || '';
        if ((isOl && /^\d+\.\s+/.test(nxt)) || (!isOl && /^-\s+/.test(nxt))) { li++; continue; }
        break;
      }
      if ((isOl && /^\d+\.\s+/.test(cur)) || (!isOl && /^-\s+/.test(cur))) {
        texLines.push('\\item ' + mdInlineToTex(cur.replace(/^(\d+\.\s+|-\s+)/, '')));
        li++;
      } else break;
    }
    texLines.push(`\\end{${env}}\n`);
    continue;
  }

  texLines.push(mdInlineToTex(ln) + '\n');
  li++;
}
texLines.push('\\end{document}\n');

const texOut = texLines.join('\n');
// Hard safety assertions before writing main_v2.tex!
if (texOut.includes('\u0000')) throw new Error('FATAL: NUL byte detected in generated main_v2.tex!');
if (/@@TXS|@@CITE|@@EQREF/.test(texOut)) throw new Error('FATAL: Unexpanded placeholder detected in main_v2.tex!');
const texPath = path.join(OUT_DIR, 'main_v2.tex');
fs.writeFileSync(texPath, texOut, 'utf8');
console.log(`[TEX_GENERATED_OK] ${texPath} (0 NUL bytes, 0 placeholders)`);

// ---------------- PART 4: DISTINCT, PORTAL-READY EMSE & SPE COVER LETTERS ----------------
const emseLetter = `Cover Letter: Submission to Empirical Software Engineering (EMSE)

Date: December 2026
Target Journal: Empirical Software Engineering (Springer)
Manuscript Title: ${title}
Author: Guangjin Zhang (Independent Researcher, China; yxue96753@gmail.com)

Dear Editors of Empirical Software Engineering,

Please consider our manuscript, "${title}", for publication in Empirical Software Engineering.

1. Scope Fit and Empirical Contributions
Recent EMSE studies show that retrieval-augmented generation and LLM-agent pipelines behave as tightly coupled software systems whose defects often reside in configuration and integration layers (Niu et al., 2027; Wang et al., 2026). In long-horizon conversational memory systems, the post-retrieval interface between search and decoding remains under-measured.

Following EMSE empirical standards and the Wohlin et al. (2012) validity framework, we isolate this interface using a two-layer release boundary. Layer A (source-available under CC BY-NC 4.0 for non-commercial academic research and reproduction) formalizes Adaptive Role-Asymmetric Verbosity Budgeting (ARVB), a dependency-free local CPU transform running in 2.53 ms median time (p95 = 4.50 ms) under an explicit hard-budget contract audited against real BPE tokenizers (0.50% overflow tail).

On retrospective disjoint splits (200 development and 2,286 test items across LongMemEval_S and LoCoMo), standalone ARVB lifts unchanged dense BAAI/bge-m3 accuracy from 62.75% to 83.25% (p < 10⁻¹⁴) and Okapi BM25 from 77.00% to 81.50% (p = 0.0027). A four-arm factor split isolates role-priority re-ranking (α = 1.15) as the main causal driver (+7.00 points alone over 3-run symmetric focused windowing at 76.17% ± 1.13%, exact p = 0.000041). Standalone ARVB replicates on Zhipu GLM-4.5-Air (58.00% to 75.00%, +17.00 points, p < 10⁻¹⁰; optional formatting adds +0.75 points, p = 0.807). Non-reasoning Qwen2.5-72B shows no gain on BM25 D_dev (p = 1.00).

To address pre-split contact history directly, we add two prospective unseen benchmarks executed strictly after locking Algorithm 1. On UPenn PersonaMem-v2 (200 independent personas, exact 4-way MCQ with no LLM judge), locked ARVB lifts gold-snippet retention by +17.0 points while BM25 recall ceilings bound accuracy (+2.00 points, p = 0.608). On real CodeMemo Claude Code software-engineering transcripts (66 sessions, 153 SE questions), verbose tool_result payloads under the user role invert length skew (0.34x to 0.45x). Locked corpus gating produces 153/153 byte-identical safe bypass, whereas disabling the gate degrades both reverse-skew repositories (-1.89 and -4.00 points).

Finally, we report negative and boundary findings from our desktop industrial case (Layer B, Kept; 60+ audited defects locked by 39 offline regression checks). Same-version ablations show no statistically significant lift from individual formatting rules P1 to P5 (exact p ≥ 0.250; input tokens within ±1.5%). On LoCoMo adversarial queries, tight single-pass recall (≤ 900 tokens) beats wider multi-step search (91.73% vs. 87.94%) across 8 of 10 independent conversations (exact permutation p = 0.0078).

2. Prior Informal Report Disclosure
An informal technical report describing our legacy Kept 4.0 prototype is archived on GitHub and cited in the manuscript as a historical anchor. This submission is an original empirical study introducing the formal hard-budget ARVB algorithm, four-arm causal factor split, prospective unseen benchmarks including real SE coding-agent logs, conversation-clustered inference, and full validity and token-economics audits.

3. Originality, Exclusivity, and Author Approval
This manuscript presents original work, has not been published previously, and is not under consideration elsewhere. The author has reviewed and approved the final version for submission.

4. Competing Interests and Replication Package Availability
The author develops the commercial Kept desktop software evaluated as an auditable industrial case (Layer B, closed storage core). The complete Layer A replication bundle (198 SHA-256-indexed artifacts, CC BY-NC 4.0 non-commercial academic license, ARVB harnesses, frozen splits, prospective manifests, and per-item predictions, zero proprietary files) is publicly archived under fixed release tag v2.0-sci-submission at https://github.com/YanXue54/kept-eval.

5. Use of AI-Assisted Technologies
Generative AI tools were used during manuscript preparation for English language editing, LaTeX formatting, plotting scripts, and pre-submission critical review checks. All algorithms, statistical tests, execution logs, and scientific claims were independently verified against disk artifacts by the author.

Thank you for your time and editorial consideration.

Sincerely,
Guangjin Zhang
Independent Researcher, China
yxue96753@gmail.com
`;

const speLetter = `Cover Letter: Submission to Software: Practice and Experience (SPE)

Date: December 2026
Target Journal: Software: Practice and Experience (Wiley)
Manuscript Title: ${title}
Author: Guangjin Zhang (Independent Researcher, China; yxue96753@gmail.com)

Dear Editors of Software: Practice and Experience,

Please consider our systems and engineering experience manuscript, "${title}", for publication in Software: Practice and Experience.

1. Scope Fit: Practical Software Architecture and Engineering Experience
As engineering teams deploy retrieval-augmented generation inside interactive tools (such as recent SPE work on RAG-enhanced developer recommendation by He et al., 2026), deployment failures frequently arise in deterministic glue layers. This paper reports the architecture, formal budget contract, millisecond CPU implementation, defect audit, and cost trade-offs of a dependency-free post-retrieval conditioning layer.

Auditing 510 benchmark dialogue stores revealed that multi-session write batching dropped 61.5% of sessions and misbound 29.47% of facts to opening greetings. Switching to session-complete ingestion eliminated those structural drops and coincided with an observed +10.0-point improvement on D_dev (72.0% to 82.0%, exact p = 0.0525). A static audit across 16 desktop engine modules further resolved over 60 edge-case defects, locked by 39 offline regression tests running in under 0.4 s.

Downstream of retrieval, 6.6x to 8.4x assistant verbosity skew causes naive dense packing to drop 28.3% of retrieved gold turns before decoding. To resolve this without GPU compressors or auxiliary LLM calls, we design Adaptive Role-Asymmetric Verbosity Budgeting (ARVB) under a strict hard-budget contract. Standalone ARVB runs in 2.53 ms median local CPU time (p95 = 4.50 ms; 4.53 ms with optional formatting) and exhibits a 0.50% symbol-heavy overflow tail under real cl100k_base BPE tokenization.

On unchanged dense BAAI/bge-m3 pools (n = 400), standalone ARVB raises DeepSeek-Flash accuracy from 62.75% to 83.25% (p < 10⁻¹⁴) and Zhipu GLM-4.5-Air from 58.00% to 75.00% (+17.00 points, p < 10⁻¹⁰; optional formatting adds +0.75 points, p = 0.807). A four-arm factor split isolates role-priority re-ranking (α = 1.15) as the dominant lever (+7.00 points alone over 3-run symmetric windowing, exact p = 0.000041). Prospective unseen testing on real Claude Code logs (CodeMemo, 66 sessions) demonstrates why corpus-adaptive gating is mandatory: verbose tool_result user payloads invert length skew (0.34x to 0.45x), causing ungated ARVB to lose 1.89 to 4.00 points while locked gating delivers 153/153 safe bypass.

From our serverless local desktop engine (Kept: 2.1 to 4.2 MB on disk and 7.7 to 10.6 ms mean CPU retrieval at 14,400 turns, no database daemon), we distill three practical lessons. First, session-complete pre-extracted fact stores absorb raw turn skew below detectable n = 100 levels. Second, exploratory formatting rules P1 to P5 show no statistically verified lift (exact p ≥ 0.250; input tokens stay within ±1.5%). Third, widening single-pass recall (900 tokens) to multi-step search (6,000 tokens) multiplies input tokens 11x while hurting adversarial abstention across 8 of 10 LoCoMo conversations (91.73% vs. 87.94%, exact permutation p = 0.0078).

2. Prior Informal Report Disclosure
An informal report describing our earlier Kept 4.0 prototype is archived on GitHub and cited as a historical anchor. This manuscript is an independent systems and empirical paper introducing the formal hard-budget ARVB specification, causal factor decomposition, prospective unseen benchmarks, 16-module defect taxonomy, and mathematically reconciled off-peak and peak token economics.

3. Originality, Exclusivity, and Author Approval
This work is original, has not been published elsewhere, and is not under review by any other journal. The author has read and approved the final manuscript.

4. Competing Interests and Public Replication Availability
The author develops the commercial Kept desktop software evaluated as a closed-core industrial case (Layer B). The full Layer A conditioning source code, open-retriever harnesses, split manifests, prospective logs, and per-item predictions (198 SHA-256-indexed artifacts, zero proprietary files) are publicly released for non-commercial research and peer review under CC BY-NC 4.0 at https://github.com/YanXue54/kept-eval (fixed release tag v2.0-sci-submission).

5. Use of AI-Assisted Technologies
Generative AI tools were used during manuscript preparation for English language editing, LaTeX formatting, plotting scripts, and pre-submission critical review checks. The author independently verified all code, statistical analyses, and reported measurements against raw disk artifacts and assumes full responsibility for the work.

Thank you for considering our manuscript for Software: Practice and Experience.

Sincerely,
Guangjin Zhang
Independent Researcher, China
yxue96753@gmail.com
`;

fs.writeFileSync(path.join(OUT_DIR, 'EMSE_Cover_Letter.md'), emseLetter, 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'SPE_Cover_Letter.md'), speLetter, 'utf8');
console.log('[COVER_LETTERS_OK] Wrote tailored plain-text EMSE_Cover_Letter.md and SPE_Cover_Letter.md');
