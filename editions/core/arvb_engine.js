'use strict';
/**
 * ARVB Core Engine (Layer A — Source-Available, PolyForm Noncommercial 1.0.0 Non-Commercial Only / 严禁商用)
 *
 * Implements Algorithm 1 ("Role-Aware Post-Retrieval Budgeting for Asymmetric Dialogue Logs",
 * Guangjin Zhang, 2026) with zero external dependencies, strict hard-budget contract,
 * automatic corpus-regime detection, and anti-misuse diagnostics.
 *
 * License: Creative Commons Attribution-NonCommercial 4.0 International (PolyForm Noncommercial 1.0.0).
 * Academic research, peer review, and personal non-commercial use are permitted with attribution.
 * Commercial use, commercial product integration, or paid SaaS/API use is STRICTLY PROHIBITED
 * without prior written authorization from Guangjin Zhang (yxue96753@gmail.com).
 */

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our',
  'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way',
  'who', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'what', 'when', 'where', 'which',
  'with', 'from', 'that', 'this', 'have', 'they', 'will', 'your', 'been', 'were', 'them', 'then',
  'than', 'into', 'just', 'like', 'some', 'time', 'very', 'about', 'after', 'could', 'would', 'should',
  'there', 'their', 'these', 'those', 'before', 'being', 'between', 'during', 'through', 'under',
  'again', 'further', 'once', 'here', 'both', 'each', 'more', 'most', 'other', 'such', 'only',
  'same', 'also', 'does', 'doing', 'done', 'made', 'make', 'many', 'much', 'still', 'tell', 'told',
  'asked', 'said', 'know', 'think', 'want', 'need', 'give', 'gave', 'take', 'took', 'come', 'came'
]);

// Exact published IsAsstRecall guard (Table A5 of manuscript)
const IS_ASST_RECALL_RE = /(assistant|recommend|suggest|advice|tips\b|recipe|wrote|explained|you\s+(?:said|told|gave|recommended|suggested|listed|mentioned)|list\s+of|what\s+did\s+you)/i;

// Bilingual default token estimator tau(x) (Section 4.1)
function defaultEstimateTokens(text) {
  const s = String(text || '');
  if (!s) return 0;
  let cjk = 0;
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (
      (code >= 0x4E00 && code <= 0x9FFF) ||
      (code >= 0x3400 && code <= 0x4DBF) ||
      (code >= 0x3040 && code <= 0x30FF) ||
      (code >= 0xAC00 && code <= 0xD7AF)
    ) {
      cjk++;
    }
  }
  return Math.ceil(cjk * 0.72 + (s.length - cjk) / 3.8);
}

function extractCoreTokens(query) {
  const raw = String(query || '').toLowerCase();
  const latin = (raw.match(/[a-z0-9_'-]{3,}/g) || []).filter(w => !STOPWORDS.has(w));
  const cjk = raw.match(/[\u4e00-\u9fff]{2,}/g) || [];
  return [...new Set([...latin, ...cjk])];
}

function normalizeWhitespace(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function hasTemporalOrNum(span) {
  return /\b(?:\d{1,4}|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|yesterday|today|tomorrow|week|month|year|ago)\b/i.test(span);
}

function spanMatchesToken(token, lowerSpan) {
  if (!token) return false;
  if (lowerSpan.includes(token)) return true;
  if (token.length >= 5) {
    const words = lowerSpan.match(/[a-z0-9_'-]{4,}/g) || [];
    for (const w of words) {
      let pref = 0;
      const lim = Math.min(token.length, w.length);
      while (pref < lim && token[pref] === w[pref]) pref++;
      if (pref >= 5 && pref / Math.max(token.length, w.length) >= 0.65) return true;
    }
  }
  return false;
}

/**
 * Deterministic query-focused sentence window extractor (Eq. 4, Section 4.1).
 */
function extractQueryFocusedWindow(text, coreTokens, maxChars = 460) {
  const s = normalizeWhitespace(text);
  const cap = Math.max(40, Math.floor(maxChars));
  if (s.length <= cap) return s;

  const spans = [];
  const re = /[^.!?\n。！？]+[.!?\n。！？]*/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const chunk = m[0].trim();
    if (!chunk) continue;
    spans.push({ text: chunk, start: m.index, end: m.index + m[0].length });
  }
  if (!spans.length) return s.slice(0, cap) + '...';

  let best = null;
  let bestScore = 0;
  for (const sp of spans) {
    const low = sp.text.toLowerCase();
    let lexHits = 0;
    for (const tok of coreTokens) {
      if (spanMatchesToken(tok, low)) lexHits++;
    }
    const score = 2.2 * lexHits + (lexHits > 0 && hasTemporalOrNum(sp.text) ? 0.7 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = sp;
    }
  }

  if (!best || bestScore === 0 || best.end <= cap) {
    return s.slice(0, cap) + '...';
  }
  const wStart = Math.max(0, Math.min(best.start, s.length - cap));
  const slice = s.slice(wStart, wStart + cap);
  return (wStart > 0 ? '...' : '') + slice + (wStart + cap < s.length ? '...' : '');
}

/**
 * Computes corpus-level speaker role statistics S_role and classifies dialogue regime.
 */
function computeCorpusStats(turns) {
  let nUser = 0, nAsst = 0, sumUser = 0, sumAsst = 0;
  for (const t of turns || []) {
    const role = String(t.role || '').toLowerCase();
    const len = String(t.text ?? t.content ?? '').length;
    if (role === 'assistant' || role === 'model' || role === 'ai') {
      nAsst++; sumAsst += len;
    } else if (role === 'user' || role === 'human') {
      nUser++; sumUser += len;
    }
  }
  const muUser = nUser > 0 ? sumUser / nUser : 0;
  const muAsst = nAsst > 0 ? sumAsst / nAsst : 0;
  const rho = muAsst / Math.max(muUser, 1);

  let regime = 'balanced';
  if (nAsst < 8 || nUser < 8) regime = 'insufficient_history';
  else if (rho < 0.7 && muUser >= 550) regime = 'reverse_skew_coding_or_tool_logs';
  else if (rho >= 2.0 && muAsst >= 550) regime = 'forward_asymmetric_assistant';
  else if (rho >= 2.0 && muAsst < 550) regime = 'forward_skew_short_replies';

  return {
    n_user: nUser,
    n_asst: nAsst,
    mu_user: Number(muUser.toFixed(1)),
    mu_asst: Number(muAsst.toFixed(1)),
    rho: Number(rho.toFixed(2)),
    regime
  };
}

function fitCharsForBudget(remTokens) {
  return Math.max(40, Math.floor(Math.max(0, remTokens) * 3.4));
}

function formatTurnLine(turn, body) {
  const datePart = turn.date ? `[${turn.date}] ` : '';
  const rolePart = String(turn.role || 'user').toUpperCase();
  return `${datePart}${rolePart}: ${body}`;
}

/**
 * Core strict hard-budget ARVB conditioning (Algorithm 1).
 *
 * @param {Array<{text?:string, content?:string, role:string, score?:number, date?:string, sessionRank?:number, turnIdx?:number}>} candidates
 * @param {string} query
 * @param {object} opts
 */
function runARVB(candidates, query, opts = {}) {
  const {
    retrieverType = 'bm25',          // 'bm25' | 'dense'
    maxTokens = 1200,
    windowChars = 460,
    rawSafetyCapChars = 1500,
    rhoThreshold = 2.0,
    minAsstMeanChars = 550,
    alpha = 1.15,                    // dense role boost
    delta = 2.5,                     // BM25 role offset
    gamma = 0.03,                    // dense lexical tie-breaker
    packPolicy = 'break',            // 'break' | 'skip-to-fit'
    corpusStats = null,              // optional precomputed stats from full history
    forceBypassGate = false,         // NEVER recommended; exposed only for diagnostics
    reverseSkewPolicy = 'safe_bypass', // 'safe_bypass' | 'sym_qwindow' (helpful for CodeMemo/tool_result logs)
    header = '=== RETRIEVED DIALOGUE MEMORY ===',
    tail = '',
    tokenizer = defaultEstimateTokens
  } = opts;

  const list = Array.isArray(candidates) ? candidates : [];
  const stats = corpusStats || computeCorpusStats(list);
  const coreTokens = extractCoreTokens(query);
  const isAsstRecall = IS_ASST_RECALL_RE.test(String(query || ''));

  const gateConditionsMet =
    stats.n_asst >= 8 &&
    stats.n_user >= 8 &&
    stats.mu_asst >= minAsstMeanChars &&
    stats.rho >= rhoThreshold &&
    !isAsstRecall;

  const active = forceBypassGate ? !isAsstRecall : gateConditionsMet;
  const reverseSymActive = !active && stats.regime === 'reverse_skew_coding_or_tool_logs' && reverseSkewPolicy === 'sym_qwindow';

  // 1. Score and rank candidates
  const scored = list.map((c, idx) => {
    const text = String(c.text ?? c.content ?? '');
    const role = String(c.role || 'user').toLowerCase();
    const isUser = role === 'user' || role === 'human';
    const baseScore = Number.isFinite(Number(c.score)) ? Number(c.score) : (list.length - idx);
    let effScore = baseScore;

    if (active) {
      if (retrieverType === 'dense') {
        const low = text.toLowerCase();
        let hits = 0;
        for (const w of coreTokens) {
          if (low.includes(w)) hits++;
        }
        // Sign-safe boost (Eq. 3): works even if cosine similarity is negative
        effScore = baseScore + (isUser ? (alpha - 1) * Math.abs(baseScore) : 0) + Math.min(0.12, gamma * hits);
      } else {
        // Unbounded BM25 offset (Eq. 2)
        effScore = baseScore + (isUser ? delta : 0);
      }
    }

    return {
      raw: c,
      text,
      role: isUser ? 'user' : (role === 'assistant' || role === 'model' || role === 'ai' ? 'assistant' : role),
      effScore,
      sessionRank: Number.isFinite(Number(c.sessionRank)) ? Number(c.sessionRank) : idx,
      turnIdx: Number.isFinite(Number(c.turnIdx)) ? Number(c.turnIdx) : idx
    };
  });

  if (active) {
    scored.sort((a, b) =>
      (b.effScore - a.effScore) ||
      (a.sessionRank - b.sessionRank) ||
      (a.turnIdx - b.turnIdx)
    );
  }

  // 2. Hard-budget partition (Eq. 5): deduct header + tail BEFORE packing turns
  const headerStr = header ? String(header).trim() : '';
  const tailStr = tail ? String(tail).trim() : '';
  const overheadTok = (headerStr ? tokenizer(headerStr) + 1 : 0) + (tailStr ? tokenizer(tailStr) + 1 : 0);
  const budgetL0 = Math.max(0, maxTokens - overheadTok);

  let usedL0 = 0;
  const packedLines = [];
  const packedMeta = [];
  let item0Trimmed = false;

  for (const item of scored) {
    let body = normalizeWhitespace(item.text);
    if (!body) continue;

    if (active && item.role === 'assistant' && body.length > windowChars) {
      body = extractQueryFocusedWindow(body, coreTokens, windowChars);
    } else if (reverseSymActive && body.length > windowChars) {
      // Optional coding-agent reverse-skew helper: window verbose tool_result payloads cleanly
      body = extractQueryFocusedWindow(body, coreTokens, windowChars);
    } else if (!active && !reverseSymActive && body.length > rawSafetyCapChars) {
      body = body.slice(0, rawSafetyCapChars) + '...';
    }

    let line = formatTurnLine(item.raw, body);
    let cost = tokenizer(line) + 1;

    if (usedL0 + cost > budgetL0) {
      if (packedLines.length === 0) {
        // Hard-budget item-0 fallback (prevents ultra-long first turn from bypassing budget B)
        const prefixTok = tokenizer(formatTurnLine(item.raw, '')) + 2;
        const fitChars = fitCharsForBudget(budgetL0 - prefixTok);
        body = extractQueryFocusedWindow(body, coreTokens, fitChars);
        line = formatTurnLine(item.raw, body);
        cost = tokenizer(line) + 1;
        item0Trimmed = true;
        if (cost > budgetL0) break;
      } else if (packPolicy === 'skip-to-fit') {
        continue;
      } else {
        break;
      }
    }

    packedLines.push(line);
    packedMeta.push({ role: item.role, date: item.raw.date || null, estTokens: cost });
    usedL0 += cost;
  }

  const sections = [];
  if (headerStr) sections.push(headerStr);
  if (packedLines.length) sections.push(packedLines.join('\n'));
  if (tailStr) sections.push(tailStr);
  const context = sections.join('\n');
  const totalEstTokens = tokenizer(context);

  const warnings = [];
  if (forceBypassGate && stats.regime === 'reverse_skew_coding_or_tool_logs') {
    warnings.push('DANGER: forceBypassGate=true on reverse-skew coding/tool logs degrades accuracy (-1.89 to -4.00 pt on CodeMemo). Keep the corpus gate enabled.');
  }
  if (!active && stats.regime === 'reverse_skew_coding_or_tool_logs' && reverseSkewPolicy === 'safe_bypass') {
    warnings.push('Reverse skew detected (verbose user/tool_result logs, rho < 0.7): ARVB safely bypassed. For coding-agent logs, you may optionally set reverseSkewPolicy: "sym_qwindow".');
  }
  if (isAsstRecall && stats.rho >= rhoThreshold) {
    warnings.push('IsAsstRecall guard active: query asks about prior assistant advice/content, so assistant replies were kept unclipped.');
  }

  return {
    context,
    lines: packedLines,
    meta: {
      mode: active ? 'arvb_active' : (reverseSymActive ? 'reverse_skew_sym_qwindow' : 'safe_bypass_raw'),
      gateActive: active,
      isAsstRecall,
      corpusStats: stats,
      budgetCap: maxTokens,
      overheadTokens: overheadTok,
      budgetL0,
      usedL0Tokens: usedL0,
      totalEstTokens,
      packedTurns: packedLines.length,
      candidateTurns: list.length,
      item0Trimmed,
      packPolicy,
      warnings
    }
  };
}

/**
 * Convenience helper for session-level dense RAG pools:
 * flattens [{ score, date, turns: [{ role, text }] }] into scored turn candidates.
 */
function flattenDenseSessions(sessions) {
  const flat = [];
  (sessions || []).forEach((sess, sRank) => {
    const score = Number.isFinite(Number(sess.score)) ? Number(sess.score) : (1 / (sRank + 1));
    const date = sess.date || sess.sessionDate || null;
    (sess.turns || sess.messages || []).forEach((t, tIdx) => {
      flat.push({
        role: t.role,
        text: t.text ?? t.content ?? '',
        score,
        date: t.date || date,
        sessionRank: sRank,
        turnIdx: tIdx
      });
    });
  });
  return flat;
}

module.exports = {
  runARVB,
  flattenDenseSessions,
  computeCorpusStats,
  extractQueryFocusedWindow,
  extractCoreTokens,
  defaultEstimateTokens,
  IS_ASST_RECALL_RE
};
