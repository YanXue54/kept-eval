'use strict';
/**
 * Budget Edition (省钱版) — 10-Line Quickstart Demo (Zero API calls, CC BY-NC 4.0)
 */
const { conditionDenseBudget, conditionBudget } = require('./index.js');

// Scenario 1: Asymmetric personal assistant chat (verbose AI replies vs brief user facts)
const asymmetricSessions = [
  {
    score: 0.84,
    date: '2026-10-02',
    turns: Array.from({ length: 10 }, (_, i) => ([
      { role: 'user', text: i === 2 ? 'I switched my dentist appointment from Friday to Tuesday morning.' : `Quick follow-up note #${i + 1}.` },
      { role: 'assistant', text: `Sure! Here is a comprehensive multi-paragraph explanation for note #${i + 1}. ` + 'Detailed background advice and general tips. '.repeat(28) }
    ])).flat()
  }
];

const res1 = conditionDenseBudget(asymmetricSessions, 'When is my dentist appointment?', { maxTokens: 1200 });
console.log('--- [Budget Edition | Asymmetric Chat] ---');
console.log('Mode:', res1.meta.mode, '| Skew rho:', res1.meta.corpusStats.rho, '| Tokens:', res1.meta.totalEstTokens, '/', res1.meta.budgetCap);
console.log('Contains dentist fact?', res1.context.includes('Tuesday morning'));

// Scenario 2: Reverse-skew coding agent log (verbose tool_result under user role -> automatic safe bypass!)
const codingTurns = Array.from({ length: 10 }, (_, i) => ([
  { role: 'user', score: 10 - i, text: `tool_result grep output #${i}: ` + 'src/module/file.ts:42 matched symbol. '.repeat(26) },
  { role: 'assistant', score: 9.5 - i, text: `Updated line 42 in file #${i} and verified tests.` }
])).flat();

const res2 = conditionBudget(codingTurns, 'Which line was updated in file 0?', { maxTokens: 1200 });
console.log('\n--- [Budget Edition | Reverse-Skew Coding Log] ---');
console.log('Mode:', res2.meta.mode, '| Skew rho:', res2.meta.corpusStats.rho, '| Warnings:', res2.meta.warnings);
