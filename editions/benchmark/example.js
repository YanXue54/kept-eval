'use strict';
/**
 * Benchmark Edition (冲榜版) — High-Recall Multi-Session QA Demo (Zero API calls, CC BY-NC 4.0)
 */
const { conditionDenseBenchmark } = require('./index.js');

// Multi-session dense retrieval pool (LongMemEval-style asymmetric logs across 4 sessions)
const sessions = [1, 2, 3, 4].map(sIdx => ({
  score: 0.90 - sIdx * 0.05,
  date: `2026-09-0${sIdx}`,
  turns: Array.from({ length: 6 }, (_, i) => ([
    { role: 'user', text: i === 1 ? `In session ${sIdx}, I bought ${sIdx + 1} ceramic mugs from Kyoto.` : `Short user message ${sIdx}-${i}.` },
    { role: 'assistant', text: `Extensive multi-paragraph response for ${sIdx}-${i}. ` + 'Elaborate contextual commentary and background suggestions. '.repeat(26) }
  ])).flat()
}));

const out = conditionDenseBenchmark(sessions, 'How many ceramic mugs did I buy across all sessions?', {
  maxTokens: 3600
});

console.log('--- [Benchmark Edition | Multi-Session Dense Pool] ---');
console.log('Mode:', out.meta.mode, '| Policy:', out.meta.packPolicy, '| Skew rho:', out.meta.corpusStats.rho);
console.log('Packed turns:', out.meta.packedTurns, '/', out.meta.candidateTurns, '| Tokens:', out.meta.totalEstTokens, '/', out.meta.budgetCap);
const sessionsKept = [1, 2, 3, 4].filter(s => out.context.includes(`In session ${s}, I bought`)).length;
console.log('Distinct gold sessions preserved:', `${sessionsKept}/4`);
