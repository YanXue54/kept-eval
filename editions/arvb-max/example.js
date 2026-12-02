'use strict';
/**
 * ARVB-Max（Layer A 冲榜高配版）— High-Spec Dense Session RAG + ARVB Demo (Zero API keys needed, PolyForm Noncommercial 1.0.0)
 *
 * Uses a lightweight deterministic mock vector embedder here so you can run offline in <50ms.
 * In real usage, swap `embedFn` for `embeddingConfig: { baseUrl, apiKey, model: 'BAAI/bge-m3' }`
 * (SiliconFlow, local Ollama bge-m3, or OpenAI).
 */
const { createMaxMemory } = require('./index.js');

// Deterministic bag-of-keywords demo embedder (replace with BAAI/bge-m3 in real deployment)
const VOCAB = ['ceramic', 'mug', 'kyoto', 'dentist', 'tokyo', 'coffee', 'marathon', 'guitar'];
async function demoEmbedFn(texts) {
  return texts.map(t => {
    const low = String(t || '').toLowerCase();
    return VOCAB.map(w => (low.includes(w) ? 1.0 : 0.05));
  });
}

async function main() {
  const mem = createMaxMemory({ embedFn: demoEmbedFn });

  for (let s = 1; s <= 4; s++) {
    mem.addSession({
      sessionId: `sess_${s}`,
      date: `2026-09-0${s}`,
      turns: Array.from({ length: 6 }, (_, i) => ([
        {
          role: 'user',
          text: i === 1
            ? `In session ${s}, I bought ${s + 1} ceramic mugs from Kyoto.`
            : `Short user follow-up ${s}-${i}.`
        },
        {
          role: 'assistant',
          text: `Long multi-paragraph assistant answer for ${s}-${i}. ` +
            'Extensive background details, recommendations, and general commentary. '.repeat(26)
        }
      ])).flat()
    });
  }

  const out = await mem.recall('How many ceramic mugs did I buy in Kyoto across all sessions?', {
    maxTokens: 3600
  });

  console.log('=== ARVB-Max（Layer A 冲榜高配版）Dense Session RAG + ARVB ===');
  console.log('Edition:', out.meta.edition);
  console.log('Retriever:', out.meta.retrieverUsed, '| Mode:', out.meta.mode, '| Policy:', out.meta.packPolicy);
  console.log('Skew rho:', out.meta.corpusStats.rho, '| Tokens:', out.meta.totalEstTokens, '/', out.meta.budgetCap);
  const kept = [1, 2, 3, 4].filter(s => out.context.includes(`In session ${s}, I bought`)).length;
  console.log('Distinct gold sessions preserved:', `${kept}/4`);
}

main().catch(err => { console.error(err); process.exit(1); });
