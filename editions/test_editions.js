'use strict';
/**
 * Automated Verification & Anti-Misuse Test Suite for:
 *   - Kept R1  （省钱日用版：低成本单轮防幻觉）
 *   - Kept R1+ （冲榜实验版：宽预算多会话高召回）
 * (Zero API calls, zero external dependencies, CC BY-NC 4.0 严禁商用)
 */
const assert = require('assert');
const { conditionKeptR1, conditionDenseKeptR1 } = require('./kept-r1/index.js');
const { conditionKeptR1Plus, conditionDenseKeptR1Plus } = require('./kept-r1-plus/index.js');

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

// 1. Kept R1（省钱日用版）activates on asymmetric chat & enforces hard budget <= 1200
{
  const out = conditionDenseKeptR1(mkAsymSessions(4), 'What is my favorite tea?', { maxTokens: 1200 });
  assert.ok(out.meta.edition.startsWith('Kept R1 '));
  assert.strictEqual(out.meta.gateActive, true);
  assert.ok(out.meta.totalEstTokens <= 1200, `Hard budget violated: ${out.meta.totalEstTokens}`);
  assert.ok(out.context.includes('oolong #1'), 'Gold brief user fact must survive in Kept R1');
  console.log('[PASS 1/8] Kept R1（省钱日用版）activates on asymmetric chat and honors <= 1,200 hard budget');
}

// 2. Kept R1 refuses forceBypassGate & warns on oversized budget > 2400
{
  const out = conditionKeptR1(mkBalancedTurns(), 'Which cabin did we book?', { maxTokens: 4000, forceBypassGate: true });
  assert.strictEqual(out.meta.gateActive, false, 'Kept R1 must keep safety gate locked ON');
  assert.ok(out.meta.warnings.some(w => w.includes('超出日常聊天建议范围')), 'Must warn on maxTokens > 2400');
  assert.ok(out.meta.warnings.some(w => w.includes('forceBypassGate')), 'Must warn when forceBypassGate attempted');
  console.log('[PASS 2/8] Kept R1（省钱日用版）anti-misuse guards trigger cleanly (locks safety gate + warns on wide budget)');
}

// 3. Reverse-skew coding-agent logs safely bypass by default AND support opt-in sym_qwindow
{
  const safeOut = conditionKeptR1(mkReverseCodingTurns(), 'Which line in parser.ts was patched?', { maxTokens: 1200 });
  assert.strictEqual(safeOut.meta.corpusStats.regime, 'reverse_skew_coding_or_tool_logs');
  assert.strictEqual(safeOut.meta.mode, 'safe_bypass_raw');
  assert.ok(safeOut.meta.warnings.some(w => w.includes('Reverse skew detected')));

  const symOut = conditionKeptR1(mkReverseCodingTurns(), 'Which line in parser.ts was patched?', {
    maxTokens: 1200,
    reverseSkewPolicy: 'sym_qwindow'
  });
  assert.strictEqual(symOut.meta.mode, 'reverse_skew_sym_qwindow');
  assert.ok(symOut.meta.packedTurns > safeOut.meta.packedTurns, 'sym_qwindow should pack more turns on reverse-skew logs');
  console.log('[PASS 3/8] Reverse-skew coding logs safely bypass by default and expand cleanly under opt-in sym_qwindow');
}

// 4. IsAsstRecall guard protects assistant-content queries
{
  const out = conditionDenseKeptR1(mkAsymSessions(2), 'What recipe did you recommend earlier?', { maxTokens: 1200 });
  assert.strictEqual(out.meta.isAsstRecall, true);
  assert.strictEqual(out.meta.gateActive, false);
  console.log('[PASS 4/8] IsAsstRecall guard preserves assistant replies on advice/recipe recall queries');
}

// 5. Hard-budget item-0 fallback prevents ultra-long first turn from exceeding cap
{
  const giantTurn = [{ role: 'user', score: 10, text: 'CRITICAL_KEY_DATE_2026_11_15 ' + 'massive pasted document text '.repeat(800) }];
  const out = conditionKeptR1(giantTurn, 'What is CRITICAL_KEY_DATE_2026_11_15?', { maxTokens: 300 });
  assert.strictEqual(out.meta.item0Trimmed, true);
  assert.ok(out.meta.totalEstTokens <= 300, `Item-0 overflow: ${out.meta.totalEstTokens}`);
  assert.ok(out.context.includes('CRITICAL_KEY_DATE_2026_11_15'));
  console.log('[PASS 5/8] Item-0 hard-budget fallback safely trims ultra-long first turn within cap');
}

// 6. Kept R1+（冲榜实验版）preserves all 4 sessions under skip-to-fit <= 3600
{
  const out = conditionDenseKeptR1Plus(mkAsymSessions(4), 'List all favorite teas across sessions', { maxTokens: 3600 });
  assert.ok(out.meta.edition.startsWith('Kept R1+ '));
  assert.strictEqual(out.meta.packPolicy, 'skip-to-fit');
  assert.ok(out.meta.totalEstTokens <= 3600);
  for (let s = 1; s <= 4; s++) {
    assert.ok(out.context.includes(`oolong #${s}`), `Missing session ${s} fact in Kept R1+`);
  }
  console.log('[PASS 6/8] Kept R1+（冲榜实验版）preserves 4/4 multi-session user facts within <= 3,600 hard budget');
}

// 7. Kept R1+ warns if misused for daily_chat OR if experimentalPresentation is opted in
{
  const out = conditionDenseKeptR1Plus(mkAsymSessions(2), 'Quick daily chat question', {
    workload: 'daily_chat',
    experimentalPresentation: true
  });
  assert.ok(out.meta.warnings.some(w => w.includes('防误用告警')));
  assert.ok(out.meta.warnings.some(w => w.includes('presentation.js')));
  console.log('[PASS 7/8] Kept R1+（冲榜实验版）warns clearly on daily_chat misuse and experimental presentation opt-in');
}

// 8. Custom exact tokenizer callback supported without changing Algorithm 1
{
  let calls = 0;
  const customTok = s => { calls++; return Math.ceil(String(s || '').length / 3); };
  const out = conditionDenseKeptR1(mkAsymSessions(2), 'What is my favorite tea?', { maxTokens: 600, tokenizer: customTok });
  assert.ok(calls > 5, 'Custom tokenizer callback must be invoked');
  assert.ok(out.meta.totalEstTokens <= 600);
  console.log('[PASS 8/8] Custom tokenizer callback honored strictly within budget');
}

console.log('\nALL 8 KEPT R1 & KEPT R1+ EDITION TESTS PASSED (0 proprietary imports, 0 API calls).');
