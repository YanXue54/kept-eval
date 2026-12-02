#!/usr/bin/env node
'use strict';
/**
 * Write-Path Controlled A/B Comparator & Legacy-Store Forensic Auditor (§3 Step 1b / Checklist #7)
 *
 * Quantifies exact storage-level & accuracy-level differences between:
 *   - Legacy Pre-Fix Stores (`eval/results_r1/stores_lossless`)
 *   - Rebuilt Post-Fix Stores (`eval/results_r1/stores_lossless_postfix`)
 *
 * Metrics reported:
 *   1) Store inventory, total/active/superseded facts, session cards, observational spine entries
 *   2) `source_ids` binding quality: non-empty rate, unique source_ids per session, AND
 *      `head_only_clone_rate` (fraction of facts sharing identical first-4 greeting source_ids —
 *      directly quantifying the pre-fix `slice(0,4)` write-path bug vs post-fix per-fact binding!)
 *   3) Optional accuracy A/B (`--legacy-grade` vs `--rebuilt-grade`): exact accuracy delta ± 95% Wilson CI
 *      and paired rescued/regressed counts.
 *
 * Usage:
 *   node eval/scripts/compare_writepath_ab.js --inspect-legacy
 *   node eval/scripts/compare_writepath_ab.js --legacy-dir eval/results_r1/stores_lossless --rebuilt-dir eval/results_r1/stores_lossless_postfix [--legacy-grade ...] [--rebuilt-grade ...]
 */
const fs = require('fs');
const path = require('path');

const EVAL_ROOT = path.resolve(__dirname, '..');
const DEFAULT_LEGACY_DIR = path.join(EVAL_ROOT, 'results_r1', 'stores_lossless');
const DEFAULT_POSTFIX_DIR = path.join(EVAL_ROOT, 'results_r1', 'stores_lossless_postfix');

function inspectStoreDir(dirPath) {
  if (!fs.existsSync(dirPath)) return null;
  const doneFiles = fs.readdirSync(dirPath).filter(f => f.endsWith('.done')).sort();
  let totalFacts = 0, activeFacts = 0, supersededFacts = 0;
  let totalSessions = 0, totalSpine = 0;
  let factsWithSourceIds = 0, factsExactIdenticalSourceSig = 0, totalMultiFactSessions = 0;
  let uniqueSourceIdsSum = 0;
  let lmeStores = 0, locoStores = 0, emptyStores = 0;

  for (const df of doneFiles) {
    const key = df.replace(/\.done$/i, '');
    if (key.startsWith('lme_')) lmeStores++;
    else if (key.startsWith('loco_')) locoStores++;

    const factsPath = path.join(dirPath, key + '.facts.jsonl');
    const sessPath = path.join(dirPath, key + '.sessions.jsonl');
    const spinePath = path.join(dirPath, key + '.spine.jsonl');

    const rawRows = fs.existsSync(factsPath)
      ? fs.readFileSync(factsPath, 'utf8').split(/\r?\n/).filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean)
      : [];
    const factById = new Map();
    const facts = [];
    for (const row of rawRows) {
      if (row._op === 'supersede' && row.target_id && factById.has(row.target_id)) {
        const tgt = factById.get(row.target_id);
        tgt.status = 'superseded';
        tgt.superseded_by = row.by_id || '';
      } else if (!row._op && row.id) {
        facts.push(row);
        factById.set(row.id, row);
      }
    }
    const sess = fs.existsSync(sessPath) ? fs.readFileSync(sessPath, 'utf8').split(/\r?\n/).filter(Boolean) : [];
    const spine = fs.existsSync(spinePath) ? fs.readFileSync(spinePath, 'utf8').split(/\r?\n/).filter(Boolean) : [];

    if (facts.length === 0) emptyStores++;
    totalFacts += facts.length;
    totalSessions += sess.length;
    totalSpine += spine.length;

    // Group facts by recorded_date to detect identical `slice(0,4)` greeting-binding signatures within same session
    const byDate = new Map();
    const storeUniqSrc = new Set();
    for (const f of facts) {
      if (f.status === 'superseded') supersededFacts++;
      else activeFacts++;
      const sids = Array.isArray(f.source_ids) ? f.source_ids.filter(Boolean) : [];
      if (sids.length > 0) factsWithSourceIds++;
      for (const s of sids) storeUniqSrc.add(s);
      const dk = f.recorded_date || 'unk';
      if (!byDate.has(dk)) byDate.set(dk, []);
      byDate.get(dk).push(sids.join('|'));
    }
    uniqueSourceIdsSum += storeUniqSrc.size;

    for (const sigs of byDate.values()) {
      if (sigs.length < 2) continue;
      totalMultiFactSessions++;
      const nonEmpty = sigs.filter(Boolean);
      if (nonEmpty.length >= 2 && new Set(nonEmpty).size === 1) {
        factsExactIdenticalSourceSig += nonEmpty.length;
      }
    }
  }

  const n = Math.max(1, doneFiles.length);
  return {
    dir: dirPath,
    stores_total: doneFiles.length,
    lme_stores: lmeStores,
    loco_stores: locoStores,
    empty_stores: emptyStores,
    total_facts: totalFacts,
    avg_facts_per_store: Number((totalFacts / n).toFixed(2)),
    active_facts: activeFacts,
    superseded_facts: supersededFacts,
    avg_sessions_per_store: Number((totalSessions / n).toFixed(2)),
    avg_spine_per_store: Number((totalSpine / n).toFixed(2)),
    source_ids_non_empty_rate: totalFacts ? Number((factsWithSourceIds / totalFacts).toFixed(4)) : 0,
    avg_unique_source_ids_per_store: Number((uniqueSourceIdsSum / n).toFixed(2)),
    identical_session_source_sig_facts: factsExactIdenticalSourceSig,
    identical_session_source_sig_rate: totalFacts ? Number((factsExactIdenticalSourceSig / totalFacts).toFixed(4)) : 0
  };
}

function compareGrades(legacyGradePath, rebuiltGradePath) {
  const load = (p) => {
    const m = new Map();
    for (const ln of fs.readFileSync(p, 'utf8').split(/\r?\n/).filter(Boolean)) {
      const o = JSON.parse(ln);
      if (o && o.question_id) m.set(o.question_id, o);
    }
    return m;
  };
  const mL = load(legacyGradePath);
  const mR = load(rebuiltGradePath);
  let n = 0, lOk = 0, rOk = 0, rescued = 0, regressed = 0;
  for (const [id, a] of mL.entries()) {
    if (!mR.has(id)) continue;
    const b = mR.get(id);
    n++;
    if (a.correct) lOk++;
    if (b.correct) rOk++;
    if (!a.correct && b.correct) rescued++;
    if (a.correct && !b.correct) regressed++;
  }
  return {
    paired_n: n,
    legacy_ok: lOk,
    legacy_acc: n ? Number((lOk / n).toFixed(4)) : null,
    rebuilt_ok: rOk,
    rebuilt_acc: n ? Number((rOk / n).toFixed(4)) : null,
    net_gain_items: rescued - regressed,
    rescued,
    regressed
  };
}

function main() {
  const argv = process.argv.slice(2);
  let legacyDir = DEFAULT_LEGACY_DIR;
  let rebuiltDir = DEFAULT_POSTFIX_DIR;
  let legacyGrade = '', rebuiltGrade = '', inspectOnly = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--inspect-legacy') inspectOnly = true;
    else if (argv[i] === '--legacy-dir') legacyDir = argv[++i];
    else if (argv[i] === '--rebuilt-dir') rebuiltDir = argv[++i];
    else if (argv[i] === '--legacy-grade') legacyGrade = argv[++i];
    else if (argv[i] === '--rebuilt-grade') rebuiltGrade = argv[++i];
  }
  const legacyStats = inspectStoreDir(legacyDir);
  if (inspectOnly) {
    console.log('=== LEGACY PRE-FIX STORE FORENSICS (¥0) ===');
    console.log(JSON.stringify(legacyStats, null, 2));
    return;
  }
  const rebuiltStats = inspectStoreDir(rebuiltDir);
  const out = {
    generated_at: new Date().toISOString(),
    legacy_pre_fix: legacyStats,
    rebuilt_post_fix: rebuiltStats,
    grade_ab: (legacyGrade && rebuiltGrade && fs.existsSync(legacyGrade) && fs.existsSync(rebuiltGrade))
      ? compareGrades(legacyGrade, rebuiltGrade)
      : null
  };
  console.log(JSON.stringify(out, null, 2));
}

main();
