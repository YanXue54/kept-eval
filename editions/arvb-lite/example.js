'use strict';
/**
 * ARVB-Lite（Layer A 省钱日用版）— End-to-End Local Memory Demo (Zero API keys required, PolyForm Noncommercial 1.0.0)
 */
const { createLiteMemory } = require('./index.js');

async function main() {
  // 1) Offline zero-cost personal chat memory (BM25 + ARVB; pass embeddingConfig for BGE-M3 Dense)
  const mem = createLiteMemory();

  for (let s = 1; s <= 3; s++) {
    mem.addSession({
      sessionId: `chat_${s}`,
      date: `2026-10-0${s}`,
      turns: Array.from({ length: 4 }, (_, i) => ([
        {
          role: 'user',
          text: (s === 2 && i === 1)
            ? '把周五的牙医预约改到了下周二上午 10 点，别忘了提醒我。'
            : `日常随口聊第 ${s}-${i} 句。`
        },
        {
          role: 'assistant',
          text: `好的没问题！关于第 ${s}-${i} 件事，我帮你整理一份非常详细的注意事项与长篇背景建议：` +
            '以下是长篇大论的助手回复填充内容，通常比用户提问长 6 到 8 倍。'.repeat(24)
        }
      ])).flat()
    });
  }

  const res = await mem.recall('我的牙医预约改到什么时候了？', { maxTokens: 1200 });
  console.log('=== ARVB-Lite（Layer A 省钱日用版）End-to-End Recall ===');
  console.log('Edition:', res.meta.edition);
  console.log('Retriever:', res.meta.retrieverUsed, '| Mode:', res.meta.mode, '| Skew rho:', res.meta.corpusStats.rho);
  console.log('Tokens:', res.meta.totalEstTokens, '/', res.meta.budgetCap, '| Packed turns:', res.meta.packedTurns);
  console.log('Dentist appointment preserved?', res.context.includes('下周二上午 10 点'));
}

main().catch(err => { console.error(err); process.exit(1); });
