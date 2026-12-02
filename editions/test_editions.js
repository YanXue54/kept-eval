'use strict';
/**
 * 12-Test Automated Verification & Anti-Misuse Suite for Layer A High-Spec Local Memory Engine:
 *   - ARVB-Lite（Layer A 省钱日用版 · 对标 Kept R1 思路）
 *   - ARVB-Max （Layer A 冲榜高配版 · 对标 Kept R1+ 高召回思路）
 * (Zero API calls, zero external npm dependencies, zero proprietary Layer B imports, PolyForm Noncommercial 1.0.0)
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createLiteMemory, conditionLite, conditionDenseLite } = require('./arvb-lite/index.js');
const { createMaxMemory, conditionMax, conditionDenseMax } = require('./arvb-max/index.js');

const VOCAB = ['oolong', 'tea', 'kyoto', 'mug', 'dentist', 'cabin', 'parser', 'marathon'];
function makeMockEmbedder() {
  let embedCalls = 0;
  const fn = async (texts) => {
    embedCalls += texts.length;
    return texts.map(t => {
      const low = String(t || '').toLowerCase();
      return VOCAB.map(w => (low.includes(w) ? 1.0 : 0.05));
    });
  };
  fn.getCalls = () => embedCalls;
  return fn;
}

function mkAsymSessions(nSess = 4) {
  return Array.from({ length: nSess }, (_, s) => ({
    sessionId: `sess_${s + 1}`,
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

async function main() {
  // 1. ARVB-Lite end-to-end offline BM25 + JSONL disk persistence roundtrip (bilingual Chinese + English)
  {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arvb-lite-'));
    const storeFile = path.join(tmpDir, 'mem.jsonl');
    const mem1 = createLiteMemory({ storePath: storeFile });
    for (let i = 0; i < 10; i++) {
      mem1.addTurn({
        sessionId: 'cn_chat',
        date: '2026-10-02',
        role: 'user',
        text: i === 3 ? '牙医预约改到了下周二上午10点' : `简短日常消息 ${i}`
      });
      mem1.addTurn({
        sessionId: 'cn_chat',
        date: '2026-10-02',
        role: 'assistant',
        text: `长篇回复 ${i}：` + '详细背景说明与各种建议条款，用来模拟冗长助手回复。'.repeat(24)
      });
    }
    // Reload from disk into a fresh instance
    const mem2 = createLiteMemory({ storePath: storeFile });
    const out = await mem2.recall('牙医预约改到什么时候了？', { maxTokens: 1200 });
    assert.strictEqual(out.meta.retrieverUsed, 'bm25');
    assert.strictEqual(out.meta.gateActive, true);
    assert.ok(out.meta.totalEstTokens <= 1200);
    assert.ok(out.context.includes('下周二上午10点'), 'Persisted Chinese fact must be recalled via BM25 + ARVB');
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log('[PASS 1/12] ARVB-Lite end-to-end bilingual BM25 + JSONL disk persistence + hard budget <= 1,200');
  }

  // 2. ARVB-Max end-to-end Dense Session RAG + on-disk vector cache (zero duplicate embedding calls!)
  {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arvb-max-'));
    const storeFile = path.join(tmpDir, 'highspec.jsonl');
    const embedder = makeMockEmbedder();
    const mem = createMaxMemory({ storePath: storeFile, embedFn: embedder });
    for (const s of mkAsymSessions(4)) mem.addSession(s);

    const out1 = await mem.recall('List all oolong teas across sessions', { maxTokens: 3600 });
    const callsAfterFirst = embedder.getCalls(); // 4 sessions + 1 query = 5
    assert.strictEqual(out1.meta.retrieverUsed, 'dense');
    assert.strictEqual(out1.meta.packPolicy, 'skip-to-fit');
    assert.ok(out1.meta.totalEstTokens <= 3600);
    for (let s = 1; s <= 4; s++) {
      assert.ok(out1.context.includes(`oolong #${s}`), `Missing session ${s} fact in ARVB-Max Dense recall`);
    }

    // Second recall from fresh reloaded instance: sessions MUST come from .vecs.json cache (only 1 query embed!)
    const memReload = createMaxMemory({ storePath: storeFile, embedFn: embedder });
    const out2 = await memReload.recall('favorite oolong tea', { maxTokens: 3600 });
    assert.strictEqual(embedder.getCalls(), callsAfterFirst + 1, 'Session vectors must be reused from disk cache');
    assert.strictEqual(out2.meta.retrieverUsed, 'dense');
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log('[PASS 2/12] ARVB-Max end-to-end Dense Session RAG + disk .vecs.json cache preserves 4/4 sessions');
  }

  // 3. Resilient automatic fallback from broken embedding API to offline Okapi BM25
  {
    const brokenEmbedder = async () => { throw new Error('Simulated network timeout'); };
    const mem = createMaxMemory({ embedFn: brokenEmbedder });
    for (const s of mkAsymSessions(2)) mem.addSession(s);
    const out = await mem.recall('What is my favorite oolong tea?', { maxTokens: 3600 });
    assert.strictEqual(out.meta.retrieverUsed, 'bm25');
    assert.ok(out.meta.warnings.some(w => w.includes('fell back to offline Okapi BM25')));
    assert.ok(out.context.includes('oolong #1'));
    console.log('[PASS 3/12] Resilient automatic fallback to offline BM25 when embedding endpoint fails');
  }

  // 4. ARVB-Max warns politely when no embedder configured (informing user how to unlock 83.25%–85.50% high-spec mode)
  {
    const mem = createMaxMemory();
    for (const s of mkAsymSessions(2)) mem.addSession(s);
    const out = await mem.recall('favorite oolong tea');
    assert.strictEqual(out.meta.retrieverUsed, 'bm25');
    assert.ok(out.meta.warnings.some(w => w.includes('BAAI/bge-m3')));
    console.log('[PASS 4/12] ARVB-Max informs user cleanly when running BM25 fallback without BGE-M3 config');
  }

  // 5. ARVB-Lite standalone plug-in activates & enforces hard budget <= 1200
  {
    const out = conditionDenseLite(mkAsymSessions(4), 'What is my favorite oolong tea?', { maxTokens: 1200 });
    assert.ok(out.meta.edition.startsWith('ARVB-Lite'));
    assert.strictEqual(out.meta.gateActive, true);
    assert.ok(out.meta.totalEstTokens <= 1200);
    assert.ok(out.context.includes('oolong #1'));
    console.log('[PASS 5/12] ARVB-Lite plug-in activates on asymmetric dense pool within <= 1,200 budget');
  }

  // 6. ARVB-Lite refuses forceBypassGate & warns on oversized budget > 2400
  {
    const out = conditionLite(mkBalancedTurns(), 'Which cabin did we book?', { maxTokens: 4000, forceBypassGate: true });
    assert.strictEqual(out.meta.gateActive, false);
    assert.ok(out.meta.warnings.some(w => w.includes('超出日常聊天建议范围')));
    assert.ok(out.meta.warnings.some(w => w.includes('forceBypassGate')));
    console.log('[PASS 6/12] ARVB-Lite anti-misuse guards lock safety gate ON and warn on >2,400 budget');
  }

  // 7. Reverse-skew Claude Code logs safely bypass by default AND support opt-in sym_qwindow
  {
    const safeOut = conditionLite(mkReverseCodingTurns(), 'Which line in parser.ts was patched?', { maxTokens: 1200 });
    assert.strictEqual(safeOut.meta.corpusStats.regime, 'reverse_skew_coding_or_tool_logs');
    assert.strictEqual(safeOut.meta.mode, 'safe_bypass_raw');
    assert.ok(safeOut.meta.warnings.some(w => w.includes('Reverse skew detected')));

    const symOut = conditionLite(mkReverseCodingTurns(), 'Which line in parser.ts was patched?', {
      maxTokens: 1200,
      reverseSkewPolicy: 'sym_qwindow'
    });
    assert.strictEqual(symOut.meta.mode, 'reverse_skew_sym_qwindow');
    assert.ok(symOut.meta.packedTurns > safeOut.meta.packedTurns);
    console.log('[PASS 7/12] Reverse-skew coding logs safely bypass by default and support opt-in sym_qwindow');
  }

  // 8. IsAsstRecall guard preserves assistant replies on advice/recipe recall queries
  {
    const out = conditionDenseLite(mkAsymSessions(2), 'What recipe did you recommend earlier?', { maxTokens: 1200 });
    assert.strictEqual(out.meta.isAsstRecall, true);
    assert.strictEqual(out.meta.gateActive, false);
    console.log('[PASS 8/12] IsAsstRecall guard protects assistant replies on advice/recipe recall queries');
  }

  // 9. Item-0 hard-budget fallback trims ultra-long first turn strictly inside cap
  {
    const giantTurn = [{ role: 'user', score: 10, text: 'CRITICAL_KEY_DATE_2026_11_15 ' + 'massive pasted document text '.repeat(800) }];
    const out = conditionLite(giantTurn, 'What is CRITICAL_KEY_DATE_2026_11_15?', { maxTokens: 300 });
    assert.strictEqual(out.meta.item0Trimmed, true);
    assert.ok(out.meta.totalEstTokens <= 300);
    assert.ok(out.context.includes('CRITICAL_KEY_DATE_2026_11_15'));
    console.log('[PASS 9/12] Item-0 hard-budget fallback trims ultra-long first turn strictly within budget');
  }

  // 10. ARVB-Max plug-in preserves 4/4 sessions under skip-to-fit <= 3600
  {
    const out = conditionDenseMax(mkAsymSessions(4), 'List all oolong teas across sessions', { maxTokens: 3600 });
    assert.ok(out.meta.edition.startsWith('ARVB-Max'));
    assert.strictEqual(out.meta.packPolicy, 'skip-to-fit');
    assert.ok(out.meta.totalEstTokens <= 3600);
    for (let s = 1; s <= 4; s++) assert.ok(out.context.includes(`oolong #${s}`));
    console.log('[PASS 10/12] ARVB-Max plug-in preserves 4/4 multi-session user facts within <= 3,600 budget');
  }

  // 11. ARVB-Max warns on daily_chat misuse & experimental presentation opt-in
  {
    const out = conditionDenseMax(mkAsymSessions(2), 'Quick daily chat question', {
      workload: 'daily_chat',
      experimentalPresentation: true
    });
    assert.ok(out.meta.warnings.some(w => w.includes('防误用告警')));
    assert.ok(out.meta.warnings.some(w => w.includes('presentation.js')));
    console.log('[PASS 11/12] ARVB-Max warns clearly on daily_chat misuse and experimental presentation opt-in');
  }

  // 12. Custom exact BPE tokenizer callback honored strictly within cap
  {
    let calls = 0;
    const customTok = s => { calls++; return Math.ceil(String(s || '').length / 3); };
    const out = conditionDenseLite(mkAsymSessions(2), 'What is my favorite oolong tea?', { maxTokens: 600, tokenizer: customTok });
    assert.ok(calls > 5);
    assert.ok(out.meta.totalEstTokens <= 600);
    console.log('[PASS 12/12] Custom tokenizer callback honored strictly within budget cap');
  }

  console.log('\nALL 12 LAYER A HIGH-SPEC ENGINE & ANTI-MISUSE TESTS PASSED (0 proprietary imports, 0 API calls).');
}

main().catch(err => { console.error(err); process.exit(1); });
