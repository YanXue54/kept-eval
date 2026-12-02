'use strict';
/**
 * Automated Verification & Anti-Misuse Test Suite for Budget Edition & Benchmark Edition
 * (Zero API calls, zero external dependencies, CC BY-NC 4.0)
 */
const assert = require('assert');
const { conditionBudget, conditionDenseBudget } = require('./budget/index.js');
const { conditionBenchmark, conditionDenseBenchmark } = require('./benchmark/index.js');

function mkAsymSessions(nSess = 4) {
  return Array.from({ length: nSess }, (_, s) => ({
    score: 0.88 - s * 0.04,
    date: `2026-08-0${s + 1}`,
    turns: Array.from({ length: 6 }, (_, i) => ([
      { role: 'user', text: i === 2 ? `Fact S${s + 1}: favorite tea is oolong #${s + 1}.` : `Brief note ${s}-${i}.` },
      { role: 'assistant', text: `Long detailed reply ${s}-${i}. ` + 'Extra multi-paragraph elaboration and context. '.repeat(28) }
    ])).flat()
  }));
}

function mkBalancedTurns() {
  return Array.from({ length: 12 }, (_, i) => ([
    { role: 'user', score: 12 - i, text: `Hey Sam, did we book the hiking cabin for October ${i + 1}? Let me know soon!` },
    { role: 'assistant', score: 11.5 - i, text: `Yeah Alex, I reserved cabin #${i + 1} near Pine Lake for that weekend already.` }
  ])).flat();
}

function mkReverseCodingTurns() {
  return Array.from({ length: 10 }, (_, i) => ([
    { role: 'user', score: 10 - i, text: `tool_result file dump #${i}: ` + `const line_${i} = "src/core/parser.ts:108 fix"; `.repeat(24) },
    { role: 'assistant', score: 9.5 - i, text: `Patched parser.ts line 108 in step #${i}.` }
  ])).flat();
}

// 1. Budget Edition activates on asymmetric chat & enforces hard budget <= 1200
{
  const out = conditionDenseBudget(mkAsymSessions(4), 'What is my favorite tea?', { maxTokens: 1200 });
  assert.strictEqual(out.meta.edition, 'budget');
  assert.strictEqual(out.meta.gateActive, true);
  assert.ok(out.meta.totalEstTokens <= 1200, `Hard budget violated: ${out.meta.totalEstTokens}`);
  assert.ok(out.context.includes('oolong #1'), 'Gold brief user fact must survive in Budget Edition');
  console.log('[PASS 1/8] Budget Edition activates on asymmetric chat and honors <= 1,200 hard budget');
}

// 2. Budget Edition refuses forceBypassGate & warns on oversized budget > 2400
{
  const out = conditionBudget(mkBalancedTurns(), 'Which cabin did we book?', { maxTokens: 4000, forceBypassGate: true });
  assert.strictEqual(out.meta.gateActive, false, 'Budget Edition must keep safety gate locked ON');
  assert.ok(out.meta.warnings.some(w => w.includes('exceeds recommended daily-chat range')), 'Must warn on maxTokens > 2400');
  assert.ok(out.meta.warnings.some(w => w.includes('ignored forceBypassGate')), 'Must warn when forceBypassGate attempted');
  console.log('[PASS 2/8] Budget Edition anti-misuse guards trigger cleanly (locks safety gate + warns on wide budget)');
}

// 3. Reverse-skew coding-agent logs safely bypass by default AND support opt-in sym_qwindow
{
  const safeOut = conditionBudget(mkReverseCodingTurns(), 'Which line in parser.ts was patched?', { maxTokens: 1200 });
  assert.strictEqual(safeOut.meta.corpusStats.regime, 'reverse_skew_coding_or_tool_logs');
  assert.strictEqual(safeOut.meta.mode, 'safe_bypass_raw');
  assert.ok(safeOut.meta.warnings.some(w => w.includes('Reverse skew detected')));

  const symOut = conditionBudget(mkReverseCodingTurns(), 'Which line in parser.ts was patched?', {
    maxTokens: 1200,
    reverseSkewPolicy: 'sym_qwindow'
  });
  assert.strictEqual(symOut.meta.mode, 'reverse_skew_sym_qwindow');
  assert.ok(symOut.meta.packedTurns > safeOut.meta.packedTurns, 'sym_qwindow should pack more turns on reverse-skew logs');
  console.log('[PASS 3/8] Reverse-skew coding logs safely bypass by default and expand cleanly under opt-in sym_qwindow');
}

// 4. IsAsstRecall guard protects assistant-content queries
{
  const out = conditionDenseBudget(mkAsymSessions(2), 'What recipe did you recommend earlier?', { maxTokens: 1200 });
  assert.strictEqual(out.meta.isAsstRecall, true);
  assert.strictEqual(out.meta.gateActive, false);
  console.log('[PASS 4/8] IsAsstRecall guard preserves assistant replies on advice/recipe recall queries');
}

// 5. Hard-budget item-0 fallback prevents ultra-long first turn from exceeding cap
{
  const giantTurn = [{ role: 'user', score: 10, text: 'CRITICAL_KEY_DATE_2026_11_15 ' + 'massive pasted document text '.repeat(800) }];
  const out = conditionBudget(giantTurn, 'What is CRITICAL_KEY_DATE_2026_11_15?', { maxTokens: 300 });
  assert.strictEqual(out.meta.item0Trimmed, true);
  assert.ok(out.meta.totalEstTokens <= 300, `Item-0 overflow: ${out.meta.totalEstTokens}`);
  assert.ok(out.context.includes('CRITICAL_KEY_DATE_2026_11_15'));
  console.log('[PASS 5/8] Item-0 hard-budget fallback safely trims ultra-long first turn within cap');
}

// 6. Benchmark Edition preserves all 4 sessions under skip-to-fit <= 3600
{
  const out = conditionDenseBenchmark(mkAsymSessions(4), 'List all favorite teas across sessions', { maxTokens: 3600 });
  assert.strictEqual(out.meta.edition, 'benchmark');
  assert.strictEqual(out.meta.packPolicy, 'skip-to-fit');
  assert.ok(out.meta.totalEstTokens <= 3600);
  for (let s = 1; s <= 4; s++) {
    assert.ok(out.context.includes(`oolong #${s}`), `Missing session ${s} fact in Benchmark Edition`);
  }
  console.log('[PASS 6/8] Benchmark Edition preserves 4/4 multi-session user facts within <= 3,600 hard budget');
}

// 7. Benchmark Edition warns if misused for daily_chat OR if experimentalPresentation is opted in
{
  const out = conditionDenseBenchmark(mkAsymSessions(2), 'Quick daily chat question', {
    workload: 'daily_chat',
    experimentalPresentation: true
  });
  assert.ok(out.meta.warnings.some(w => w.includes('Misuse guard')));
  assert.ok(out.meta.warnings.some(w => w.includes('Experimental presentation.js')));
  console.log('[PASS 7/8] Benchmark Edition warns clearly on daily_chat misuse and experimental presentation opt-in');
}

// 8. Custom exact tokenizer callback supported without changing Algorithm 1
{
  let calls = 0;
  const customTok = s => { calls++; return Math.ceil(String(s || '').length / 3); };
  const out = conditionDenseBudget(mkAsymSessions(2), 'What is my favorite tea?', { maxTokens: 600, tokenizer: customTok });
  assert.ok(calls > 5, 'Custom tokenizer callback must be invoked');
  assert.ok(out.meta.totalEstTokens <= 600);
  console.log('[PASS 8/8] Custom tokenizer callback honored strictly within budget');
}

console.log('\nALL 8 EDITION & ANTI-MISUSE TESTS PASSED (0 proprietary imports, 0 API calls).');
