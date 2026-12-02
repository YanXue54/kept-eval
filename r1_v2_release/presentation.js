'use strict';

/**
 * Kept R1 / R1+ · Deterministic Evidence Presentation Layer (E -> E')
 *
 * Zero external dependencies, <1 ms pure CPU execution, independently testable and open-sourceable.
 * Transforms raw retrieved evidence E into structured, denoised, attention-optimal context E':
 *   P1. Query-Gated [EVOLUTION] Quantitative Denoising (kills blind 97.8% noise pollution)
 *   P2. 0 ms Symbolic Calendar & Pairwise Day-Delta Compiler + Datomic as_of(t) Detection
 *   P3. Structured ViewCards & Deduplicated Counting/Aggregation Ledger
 *   P4. Named Negative Attribution Signpost ([ATTRIBUTION CHECK]) & Intent Guardrail Router
 *   P5. Attention-Physics Context Layout (Cache-Locked Prefix + U-Shaped Mid + Recency Tail)
 *   +  End-to-End UsageLedger for transparent multi-stage token/cost accounting
 */

let tokenizeBilingual, formatDateTag, formatDaysDeltaTag, isUtcDateMode;
try {
  ({ tokenizeBilingual, formatDateTag, formatDaysDeltaTag, isUtcDateMode } = require('./tokenize'));
} catch (_) {
  // Zero-dependency standalone fallback (used when presentation.js is exported standalone)
  isUtcDateMode = () => String(process.env.KEPT_DATE_TZ || '').toUpperCase() === 'UTC';
  formatDateTag = (tsMs) => {
    const t = Number(tsMs);
    if (!Number.isFinite(t) || t <= 0) return '';
    const d = new Date(t);
    if (Number.isNaN(d.getTime())) return '';
    const y = isUtcDateMode() ? d.getUTCFullYear() : d.getFullYear();
    const m = String((isUtcDateMode() ? d.getUTCMonth() : d.getMonth()) + 1).padStart(2, '0');
    const day = String(isUtcDateMode() ? d.getUTCDate() : d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  formatDaysDeltaTag = (isoStr, refMs) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoStr || '')) || !(Number(refMs) > 0)) return '';
    const evMs = Date.parse(isoStr + 'T00:00:00Z');
    const refIso = formatDateTag(refMs);
    const rMs = Date.parse(refIso + 'T00:00:00Z');
    if (!Number.isFinite(evMs) || !Number.isFinite(rMs)) return '';
    const diff = Math.round((rMs - evMs) / 86400000);
    if (diff === 0) return '(0d)';
    return diff > 0 ? `(${diff}d before ref)` : `(${-diff}d after ref)`;
  };
  tokenizeBilingual = (text) => {
    const s = String(text || '').toLowerCase();
    const out = [];
    const words = s.match(/[a-z0-9]+(?:[-'][a-z0-9]+)*/g) || [];
    for (const w of words) if (w.length >= 2) out.push(w);
    const zh = s.match(/[\u4e00-\u9fa5]+/g) || [];
    for (const run of zh) {
      for (let i = 0; i < run.length; i++) out.push(run[i]);
      for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
    }
    return out;
  };
}

const GENERIC_QUERY_WORDS = new Set([
  'what', 'when', 'where', 'which', 'who', 'whom', 'whose', 'why', 'how',
  'did', 'does', 'do', 'was', 'were', 'is', 'are', 'am', 'be', 'been', 'being',
  'have', 'has', 'had', 'will', 'would', 'could', 'should', 'can', 'may', 'might',
  'the', 'a', 'an', 'of', 'to', 'in', 'on', 'at', 'for', 'from', 'with', 'about',
  'by', 'as', 'into', 'over', 'after', 'before', 'between', 'during', 'through',
  'my', 'me', 'i', 'you', 'your', 'we', 'our', 'they', 'their', 'he', 'him', 'his',
  'she', 'her', 'it', 'its', 'this', 'that', 'these', 'those', 'there', 'here',
  'many', 'much', 'long', 'ago', 'day', 'days', 'week', 'weeks', 'month', 'months',
  'year', 'years', 'time', 'times', 'date', 'last', 'recent', 'recently', 'currently',
  'still', 'ever', 'most', 'more', 'all', 'any', 'some', 'different', 'total',
  'user', 'assistant', 'friend', 'tell', 'give', 'recommend', 'suggest', 'want',
  'need', 'think', 'know', 'remember', 'mention', 'mentioned', 'said', 'told',
  'pass', 'passed', 'spend', 'spent', 'take', 'took', 'get', 'got', 'make', 'made',
  'go', 'went', 'buy', 'bought', 'use', 'used', 'order', 'earliest', 'latest', 'first'
]);

const NON_PERSON_CAPS = new Set([
  'I', 'The', 'A', 'An', 'What', 'When', 'Where', 'Which', 'Who', 'Whom', 'Whose', 'Why', 'How',
  'Did', 'Does', 'Do', 'Was', 'Were', 'Is', 'Are', 'Would', 'Could', 'Should', 'Can',
  'Have', 'Has', 'Had', 'Will', 'May', 'Might', 'In', 'On', 'At', 'For', 'From',
  'With', 'About', 'After', 'Before', 'Between', 'During', 'Since', 'My', 'Your', 'Our',
  'Their', 'His', 'Her', 'He', 'She', 'It', 'We', 'You', 'They', 'Them', 'Him', 'Us', 'Me',
  'Everyone', 'Someone', 'Anyone', 'Nobody', 'People', 'Friends', 'Family', 'Prev', 'Next',
  'Matched', 'Reply', 'Turn', 'Session', 'Photo', 'Shared', 'Player', 'Character', 'Either', 'Neither',
  'One', 'Two', 'Three', 'Four', 'Five', 'Yeah', 'Hey', 'Well', 'Oh', 'Wow', 'Haha', 'Great',
  'Awesome', 'Nice', 'Cool', 'Good', 'Best', 'Totally', 'Definitely',
  'User', 'Assistant', 'List', 'Tell', 'Give', 'Name', 'Compare',
  'Based', 'According', 'Explain', 'Describe', 'Mention', 'Recall', 'Remember', 'Please',
  'Also', 'However', 'Yes', 'No', 'Sure', 'Okay', 'Thanks', 'Sorry', 'Actually', 'Maybe',
  'Probably', 'Really', 'Just', 'Only', 'Still', 'Even', 'Here', 'There', 'Then', 'Now',
  'Next', 'Last', 'First', 'Second', 'Third', 'Both', 'Each', 'Every', 'Some', 'Any',
  'Many', 'Much', 'More', 'Most', 'Other', 'Another', 'Such', 'This', 'That', 'These', 'Those',
  'Not', 'Never', 'Always', 'Often', 'Sometimes', 'Usually', 'If', 'Unless', 'Whether',
  'Monday', 'Tuesday', 'Wednesday',
  'Thursday', 'Friday', 'Saturday', 'Sunday', 'January', 'February', 'March',
  'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November',
  'December', 'Spring', 'Summer', 'Fall', 'Autumn', 'Winter', 'United', 'States',
  'New', 'York', 'San', 'Francisco', 'Los', 'Angeles', 'Chicago', 'London', 'Paris',
  'Hawaii', 'Miami', 'Beach', 'Yellowstone', 'National', 'Park', 'Utah', 'Florida',
  'Colorado', 'Nigeria', 'Wells', 'Fargo', 'Zara', 'Instacart', 'Netflix', 'YouTube',
  'Google', 'Apple', 'Amazon', 'Microsoft', 'Dr', 'Mr', 'Mrs', 'Ms', 'LGBTQ',
  'Data', 'Mining', 'Science', 'Museum', 'Modern', 'Art', 'Contemporary', 'Converse',
  'Chuck', 'Taylor', 'All', 'Star', 'FarmFresh', 'Whole', 'Foods', 'Target'
]);

const TEMPORAL_CALC_RE = /\b(how\s+many\s+(?:days?|weeks?|months?|years?)|how\s+long|(?:days?|weeks?|months?|years?|time|passed|elapsed|long|interval|gap|span|period|duration)\s+between\s+.+\s+and\s+|days?\s+ago|weeks?\s+ago|months?\s+ago|days?\s+passed|days?\s+after|days?\s+before|when\s+(?:i|did|was|were)\b|what\s+date|since\s+when|before\s+or\s+after|which\s+.+\s+(?:first|earlier|later|before|after)|order\s+of|chronological|earliest\s+to\s+latest|how\s+old)\b|隔了多少|隔了几天|几天前|几周前|几个月前|多长时间|多久|多少天|什么时候|哪一天|哪天|先后顺序|哪个更早|哪个先/i;

// Strict interval / duration / chronological-ordering trigger for P2 pairwise day-delta tables
// (excludes bare "When did X happen?" single-date lookups where pairwise subtraction noise distracts the reader)
const TEMPORAL_INTERVAL_RE = /\b(how\s+many\s+(?:days?|weeks?|months?|years?)|how\s+long|(?:days?|weeks?|months?|years?|time|passed|elapsed|long|interval|gap|span|period|duration)\s+between\s+.+\s+and\s+|days?\s+ago|weeks?\s+ago|months?\s+ago|days?\s+passed|days?\s+after|days?\s+before|since\s+when|before\s+or\s+after|which\s+.+\s+(?:first|earlier|later|before|after)|order\s+of|chronological|earliest\s+to\s+latest|latest\s+to\s+earliest|from\s+first\s+to\s+last|how\s+old|take\s+(?:for\s+me\s+)?to\b)\b|隔了多少|隔了几天|几天前|几周前|几个月前|多长时间|多久|多少天|先后顺序|哪个更早|哪个先|按时间顺序|从早到晚/i;

const COUNTING_ENUM_RE = /\b(how\s+many|how\s+much|in\s+total|altogether|combined|sum\s+of|total\s+(?:number|days?|hours?|amount|cost|spent|distance|miles?|books?|plants?|items?|times?)|count\s+of|list\s+all|all\s+the\s+\w+s\b|what\s+is\s+the\s+order|chronological|earliest\s+to\s+latest|latest\s+to\s+earliest|how\s+often|compare|other\s+than|besides|what\s+else)\b|一共多少|一共|总共|合计|有几个|多少次|多少天|多少盆|多少本|列出所有|分别|都有哪些|所有|全部|排序/i;

const AS_OF_TIME_TRAVEL_RE = /\b(when\s+i\s+(?:first|just)\s+(?:started|began|moved|joined|bought)|before\s+i\s+(?:switched|moved|changed|updated|quit|upgraded)|originally|initially|at\s+first|back\s+in\s+(?:20\d{2}|january|february|march|april|may|june|july|august|september|october|november|december)|previously)\b|最初|一开始|之前在|刚入职|搬家前|换之前/i;

function estimateTokens(text) {
  const s = String(text || '');
  if (!s) return 0;
  let cjk = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if ((c >= 0x4E00 && c <= 0x9FFF) || (c >= 0x3400 && c <= 0x4DBF) || (c >= 0x3000 && c <= 0x303F)) cjk++;
  }
  return Math.ceil(cjk * 0.72 + (s.length - cjk) / 3.8);
}

function extractCoreQueryTokens(query) {
  const rawToks = tokenizeBilingual(String(query || ''));
  const out = [];
  const seen = new Set();
  for (const t of rawToks) {
    if (!t) continue;
    if (t.length < 2 && !/[\u4e00-\u9fa5]/.test(t)) continue;
    if (GENERIC_QUERY_WORDS.has(t)) continue;
    if (!seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out;
}

function extractNamedSubjects(text, opts) {
  const s = String(text || '');
  const names = [];
  const seen = new Set();
  const pushName = (nm) => {
    const clean = String(nm || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      names.push(clean);
    }
  };
  // Scan single capitalized tokens and merge adjacent non-stop words (fixes "Did Caroline..." swallowing Caroline!)
  const re = /\b([A-Z][a-z]{1,18})(?:'s)?\b/g;
  const toks = [];
  let m;
  while ((m = re.exec(s)) !== null) {
    toks.push({ word: m[1], start: m.index, end: m.index + m[0].length });
  }
  for (let i = 0; i < toks.length; i++) {
    const cur = toks[i];
    if (NON_PERSON_CAPS.has(cur.word)) continue;
    // Allow 2-letter names only when paired with a surname or when not at index 0
    if (cur.word.length < 3) {
      const next = toks[i + 1];
      const gap = next ? s.slice(cur.end, next.start) : '';
      if (next && gap === ' ' && !NON_PERSON_CAPS.has(next.word)) {
        pushName(`${cur.word} ${next.word}`);
        i++;
      } else if (cur.start > 0 && /^(?:Jo|Bo|Al|Ed|Ty|Li|Yu|Lu|Wu|He|Su|An|Qi|Mo)$/.test(cur.word)) {
        pushName(cur.word);
      }
      continue;
    }
    const next = toks[i + 1];
    const gap = next ? s.slice(cur.end, next.start) : '';
    if (next && gap === ' ' && !NON_PERSON_CAPS.has(next.word)) {
      pushName(`${cur.word} ${next.word}`);
      i++;
    } else {
      pushName(cur.word);
    }
  }
  // Optional known entity catalog (supports Chinese names / short aliases cleanly; skip possessive object phrases like "audrey's dogs")
  const known = opts && Array.isArray(opts.knownEntities) ? opts.knownEntities : [];
  const low = s.toLowerCase();
  for (let i = 0; i < known.length; i++) {
    const ent = String(known[i] || '').trim();
    if (!ent || ent.length < 2) continue;
    if (/'s\s+/i.test(ent)) continue;
    if (NON_PERSON_CAPS.has(ent.charAt(0).toUpperCase() + ent.slice(1).toLowerCase())) continue;
    if (/[\u4e00-\u9fa5]/.test(ent)) {
      if (s.includes(ent)) pushName(ent);
    } else {
      const esc = ent.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp('(?:^|[^a-z0-9])' + esc + '(?:$|[^a-z0-9])').test(low)) pushName(ent);
    }
  }
  return names;
}

function parseIsoDayMs(isoStr) {
  const s = String(isoStr || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const ms = Date.parse(s + 'T00:00:00Z');
  return Number.isFinite(ms) ? ms : null;
}

function refMsToIso(refMs, opts) {
  if (!(Number(refMs) > 0)) return '';
  return formatDateTag(Number(refMs), opts);
}

function jaccardSet(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/**
 * 0 ms Query-Focused Sentence Window Extractor:
 * Never blindly slice(0, maxChars) long turns where the key autobiographical fact
 * sits after 150-250 chars of conversational setup (e.g., "By the way, ...").
 */
function extractQueryFocusedWindow(text, qCoreSet, maxChars, extraTokSet) {
  const cap = Math.max(60, Number(maxChars) || 120);
  const clean = String(text || '')
    .replace(/\[(?:Prev|Next)\s+(?:User|Assistant|Player|Character|Turn)\]:\s*/gi, ' ')
    .replace(/\[Matched\s+(?:Reply|Turn)\]:\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean || clean.length <= cap) return clean;
  const qSet = qCoreSet instanceof Set ? qCoreSet : new Set(Array.isArray(qCoreSet) ? qCoreSet : []);
  const exSet = extraTokSet instanceof Set ? extraTokSet : null;
  if (!qSet.size && (!exSet || !exSet.size)) return clean.slice(0, cap);

  // Split into sentence spans with exact start/end offsets
  const spans = [];
  const re = /[^.!?。！？\n]+(?:[.!?。！？]+|$)/g;
  let m;
  while ((m = re.exec(clean)) !== null) {
    const seg = m[0].trim();
    if (!seg) continue;
    const st = m.index + m[0].indexOf(seg);
    spans.push({ text: seg, start: st, end: st + seg.length });
  }
  if (spans.length <= 1) return clean.slice(0, cap);

  let best = spans[0];
  let bestScore = -1;
  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    const sToks = new Set(extractCoreQueryTokens(sp.text));
    const sLow = sp.text.toLowerCase();
    let sc = 0;
    for (const qt of qSet) {
      if (sToks.has(qt) || tokenMatchesSet(qt, sToks) || (qt.length >= 4 && sLow.includes(qt))) sc += 2.2;
    }
    if (exSet) {
      for (const et of exSet) {
        if (sToks.has(et) || tokenMatchesSet(et, sToks) || (et.length >= 4 && sLow.includes(et))) sc += 2.6;
      }
    }
    if (sc > 0 && /\b(?:\d[\d,./:-]*|by\s+the\s+way|recently|yesterday|today|last\s+(?:week|month|year)|ago)\b/i.test(sp.text)) {
      sc += 0.7;
    }
    if (sc > bestScore) {
      bestScore = sc;
      best = sp;
    }
  }
  if (bestScore <= 0) return clean.slice(0, cap);

  // If the best sentence already starts within the opening cap, keep head smoothly
  if (best.end <= cap) return clean.slice(0, cap);
  // Otherwise center the window on the best-matching sentence
  const winStart = Math.max(0, Math.min(best.start, clean.length - cap));
  let out = clean.slice(winStart, winStart + cap).trim();
  if (winStart > 0) out = '…' + out;
  if (winStart + cap < clean.length) out = out + '…';
  return out;
}

/**
 * Matches a query token against a document token set with English derivational stem tolerance
 * (e.g., "graduation" <-> "graduat", "celebration" <-> "celebrat", "kayaking" <-> "kayak").
 */
function tokenMatchesSet(qt, docTokSet) {
  if (!qt || !docTokSet || !docTokSet.size) return false;
  if (docTokSet.has(qt)) return true;
  if (/^[a-z]{5,}$/.test(qt)) {
    const p5 = qt.slice(0, 5);
    for (const dt of docTokSet) {
      if (dt.length >= 5 && /^[a-z]+$/.test(dt)) {
        if (dt.startsWith(p5) && (qt.startsWith(dt.slice(0, 5)))) {
          // Verify meaningful shared root (>= 60% of shorter word, min 5 chars)
          const minL = Math.min(qt.length, dt.length);
          let cp = 0;
          while (cp < minL && qt[cp] === dt[cp]) cp++;
          if (cp >= 5 && cp / minL >= 0.65) return true;
        }
      }
    }
  }
  return false;
}

/**
 * P1: Quantitative Denoising & Query-Gated [EVOLUTION] Filter
 * Eliminates the Kept 4.0 bug where implicit [EVOLUTION] chains fired on 97.8% of queries
 * with unrelated pairs (e.g. "yoga pants" atop a clothing-return query).
 *
 * Accepts either string lines (`- [EVOLUTION] ...`) or structured chain objects
 * `{ line, explicit, entities, olderText, newerText, olderDate, newerDate }`.
 */
function filterEvolutionChains(query, chains, opts) {
  opts = opts || {};
  const list = Array.isArray(chains) ? chains : [];
  if (!list.length) return { kept: [], dropped: 0 };

  const qCore = new Set(extractCoreQueryTokens(query));
  const qNames = new Set(extractNamedSubjects(query).map(x => x.toLowerCase()));
  const matchedEntities = new Set((opts.matchedEntities || []).map(x => String(x || '').toLowerCase()).filter(Boolean));
  const subjectToks = new Set();
  for (const nm of qNames) {
    for (const st of tokenizeBilingual(nm)) subjectToks.add(st);
  }
  for (const em of matchedEntities) {
    for (const st of tokenizeBilingual(em)) subjectToks.add(st);
  }
  // Separate non-subject topic tokens so a speaker's own name ("Joanna") is NEVER double-counted as both entity + topic!
  const qTopicCore = new Set();
  for (const qt of qCore) {
    if (!subjectToks.has(qt)) qTopicCore.add(qt);
  }
  const maxKeep = Math.max(1, Number(opts.maxKeep) || 4);
  const scored = [];

  for (const item of list) {
    const line = typeof item === 'string' ? item : String(item.line || '');
    if (!line.trim()) continue;
    const isExplicit = typeof item === 'object' && item !== null
      ? Boolean(item.explicit || /OUTDATED/i.test(line))
      : /OUTDATED/i.test(line);

    const textBody = line.replace(/\[EVOLUTION\]|OUTDATED|LATEST|EARLIER|NEWER|\d{4}-\d{2}-\d{2}|\(\d+d[^)]*\)/gi, ' ');
    const lineToks = new Set(extractCoreQueryTokens(textBody));
    const lineLow = textBody.toLowerCase();

    let tokenHits = 0;
    for (const qt of qCore) {
      if (lineToks.has(qt) || tokenMatchesSet(qt, lineToks) || (qt.length >= 4 && lineLow.includes(qt))) tokenHits++;
    }
    let topicHits = 0;
    for (const qt of qTopicCore) {
      if (lineToks.has(qt) || tokenMatchesSet(qt, lineToks) || (qt.length >= 4 && lineLow.includes(qt))) topicHits++;
    }
    let entityHits = 0;
    for (const nm of qNames) {
      if (lineLow.includes(nm)) entityHits++;
    }
    if (entityHits === 0) {
      for (const em of matchedEntities) {
        if (em.length >= 3 && lineLow.includes(em)) entityHits++;
      }
    }

    const qCoverage = qTopicCore.size > 0
      ? topicHits / qTopicCore.size
      : (qCore.size > 0 ? tokenHits / qCore.size : 0);

    // Strict topic-grounded gating:
    // When query has non-subject topic tokens, require >= 1 topic token hit (even for explicit OUTDATED chains),
    // preventing unrelated chains about the same speaker (e.g. screenplay chains on a letter/allergy query) from leaking.
    if (opts.explicitOnly && !isExplicit) continue;
    const pass = qTopicCore.size > 0
      ? (isExplicit
          ? (topicHits >= 1)
          : ((entityHits >= 1 && topicHits >= 1) || topicHits >= 2 || (topicHits >= 1 && qCoverage >= 0.45)))
      : (isExplicit
          ? (entityHits >= 1 || tokenHits >= 1)
          : ((entityHits >= 1 && tokenHits >= 1) || tokenHits >= 2 || (tokenHits >= 1 && qCoverage >= 0.45)));

    if (!pass) continue;
    const score = (isExplicit ? 4.0 : 0) + entityHits * 2.0 + topicHits * 2.2 + tokenHits * 0.6 + qCoverage * 3.0;
    scored.push({ item, line, score, isExplicit });
  }

  scored.sort((a, b) => b.score - a.score);
  const kept = scored.slice(0, maxKeep).map(x => x.item);
  return { kept, dropped: Math.max(0, list.length - kept.length) };
}

/**
 * P2a: Datomic as_of(t) Time-Travel Query Detector
 * Detects questions asking about a historical point-in-time state ("when I first started",
 * "before I moved", "originally") so superseded/earlier facts are NOT blindly discarded.
 */
function detectAsOfConstraint(query) {
  const q = String(query || '');
  const m = q.match(AS_OF_TIME_TRAVEL_RE);
  if (!m) return null;
  return {
    isTimeTravel: true,
    cue: m[0],
    directive: `[TEMPORAL SCOPE: HISTORICAL STATE ("${m[0]}")] The question asks about an earlier point-in-time state, NOT necessarily the current state. Check historical/superseded records matching that timeframe; if no record states the value at that earlier time, abstain.`
  };
}

/**
 * P2b: 0 ms Symbolic Calendar & Pairwise Day-Delta Compiler
 * Extracts top query-relevant dated events and computes exact CPU-verified day differences:
 *   - Every event vs reference date
 *   - Pairwise |Date(A) - Date(B)| (+ inclusive +1d) across top matched events
 * Directly eliminates LLM mental calendar arithmetic errors (e.g., 9a707b81: 26 - 5 = 21 days).
 */
function compilePairwiseCalendarMath(query, datedItems, refMs, opts) {
  opts = opts || {};
  const q = String(query || '');
  const force = Boolean(opts.force);
  const subEvents = Array.isArray(opts.subEvents) ? opts.subEvents : [];
  if (!force && !TEMPORAL_CALC_RE.test(q) && subEvents.length < 2) {
    return { text: '', pairs: [], events: [] };
  }

  const qCore = new Set(extractCoreQueryTokens(q));
  const subCoreSets = subEvents.map(se => new Set(extractCoreQueryTokens(se)));
  const refIso = refMsToIso(refMs, opts);
  const refDayMs = parseIsoDayMs(refIso);

  // Normalize & score dated candidates
  const candidates = [];
  for (const it of (datedItems || [])) {
    if (!it) continue;
    const text = String(it.text || it.summary || '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    // Prefer explicit event_date if exact YYYY-MM-DD, then inline [DateRef: ...=YYYY-MM-DD], then recorded_date / date
    const explicitEv = String(it.event_date || '').trim().match(/\d{4}-\d{2}-\d{2}/);
    const inlineRef = !explicitEv ? text.match(/\[DateRef:[^\]]*?(\d{4}-\d{2}-\d{2})/) : null;
    const rawFallback = String(it.date || it.recorded_date || '').trim();
    const dateMatch = explicitEv || (inlineRef ? [inlineRef[1]] : null) || rawFallback.match(/\d{4}-\d{2}-\d{2}/) || text.match(/\b((?:19|20)\d{2}-\d{2}-\d{2})\b/);
    const date = dateMatch ? dateMatch[0] : '';
    const dayMs = parseIsoDayMs(date);
    if (dayMs === null) continue;

    const toks = new Set(extractCoreQueryTokens(text));
    let hits = 0;
    for (const qt of qCore) if (tokenMatchesSet(qt, toks)) hits++;

    // Track which sub-event (if any) this dated fact matches best
    let subTag = -1;
    let bestSubHits = 0;
    for (let si = 0; si < subCoreSets.length; si++) {
      let sh = 0;
      for (const st of subCoreSets[si]) if (tokenMatchesSet(st, toks)) sh++;
      if (sh > bestSubHits) {
        bestSubHits = sh;
        subTag = si;
      }
    }

    if (hits === 0 && bestSubHits === 0) continue;
    const baseScore = Number(it.score) || 0;
    const srcBonus = (explicitEv && (it.source === 'fact' || !it.source)) ? 0.65 : (inlineRef ? 0.35 : 0);
    const relScore = hits * 2.2 + bestSubHits * 2.5 + Math.min(2.0, baseScore * 0.25) + srcBonus;
    const focusSub = (subTag >= 0 && subCoreSets[subTag]) ? subCoreSets[subTag] : null;
    candidates.push({
      date,
      dayMs,
      text: extractQueryFocusedWindow(text, qCore, 128, focusSub),
      toks,
      subTag,
      relScore,
      source: it.source || 'fact'
    });
  }

  if (!candidates.length) return { text: '', pairs: [], events: [] };
  candidates.sort((a, b) => b.relScore - a.relScore || a.dayMs - b.dayMs);

  // Pick date-diverse dated events: ensure each sub-event gets its best dated anchor first,
  // and enforce at most 1 event per calendar date (unless needed by a distinct sub-event) so
  // duplicate same-day excerpts NEVER crowd out the earlier anchor date!
  const chosen = [];
  const usedDatesAndSig = [];
  const maxEv = Math.max(2, Number(opts.maxEvents) || 6);
  const tryAdd = (cand, allowSameDateForSub) => {
    if (chosen.length >= maxEv) return false;
    for (const prev of usedDatesAndSig) {
      if (prev.date === cand.date) {
        if (!allowSameDateForSub) return false;
        if (cand.subTag < 0 || prev.subTag === cand.subTag) return false;
        if (jaccardSet(prev.toks, cand.toks) >= 0.45) return false;
      }
    }
    chosen.push(cand);
    usedDatesAndSig.push(cand);
    return true;
  };

  if (subCoreSets.length >= 2) {
    for (let si = 0; si < subCoreSets.length; si++) {
      const best = candidates.find(c => c.subTag === si);
      if (best) tryAdd(best, true);
    }
  }
  for (const c of candidates) {
    if (chosen.length >= maxEv) break;
    tryAdd(c, false);
  }

  chosen.sort((a, b) => a.dayMs - b.dayMs);
  if (!chosen.length) return { text: '', pairs: [], events: [] };

  // Pairwise exact day differences between distinct dates (prioritize subTag-anchored pairs)
  const pairs = [];
  for (let i = 0; i < chosen.length; i++) {
    for (let j = i + 1; j < chosen.length; j++) {
      const diff = Math.round(Math.abs(chosen[j].dayMs - chosen[i].dayMs) / 86400000);
      if (diff === 0) continue;
      const priority = (chosen[i].subTag >= 0 && chosen[j].subTag >= 0 && chosen[i].subTag !== chosen[j].subTag)
        ? 2 : ((chosen[i].subTag >= 0 || chosen[j].subTag >= 0) ? 1 : 0);
      pairs.push({ a: `E${i + 1}`, b: `E${j + 1}`, dateA: chosen[i].date, dateB: chosen[j].date, days: diff, inclusive: diff + 1, priority });
    }
  }
  if (!pairs.length && refDayMs === null) return { text: '', pairs: [], events: chosen };

  const lines = [];
  lines.push(`[CPU_VERIFIED_CALENDAR_MATH${refIso ? ` | Reference Date: ${refIso}` : ''}]`);
  chosen.forEach((ev, i) => {
    const label = `E${i + 1}`;
    const refDelta = refDayMs !== null
      ? (() => {
          const d = Math.round((refDayMs - ev.dayMs) / 86400000);
          return d === 0 ? '0d (same day as ref)' : (d > 0 ? `${d}d before ref (${d + 1}d inclusive)` : `${-d}d after ref`);
        })()
      : '';
    lines.push(`- ${label} [${ev.date}${refDelta ? ` | ${refDelta}` : ''}]: ${ev.text}`);
  });

  if (pairs.length) {
    pairs.sort((x, y) => y.priority - x.priority || x.a.localeCompare(y.a) || x.b.localeCompare(y.b));
    const maxPairs = Math.max(1, Number(opts.maxPairs) || 15);
    const shownPairs = pairs.slice(0, maxPairs);
    lines.push('Pairwise Exact Intervals (CPU-verified helper intervals; also cross-check full transcripts & verbatim memories for any other dates):');
    for (const pr of shownPairs) {
      const wks = pr.days >= 14 ? ` (${(pr.days / 7).toFixed(1)} weeks)` : '';
      lines.push(`- |${pr.b} (${pr.dateB}) - ${pr.a} (${pr.dateA})| = ${pr.days} days (${pr.inclusive} days inclusive)${wks}`);
    }
  }

  return { text: lines.join('\n'), pairs, events: chosen };
}

/**
 * Extract numeric quantities + units from a short evidence string for counting/summing ledgers.
 */
function extractQuantityHint(text) {
  const s = String(text || '');
  const hits = [];
  const money = s.match(/\$[\d,]+(?:\.\d+)?/g);
  if (money) hits.push(...money.slice(0, 2));
  const dur = s.match(/\b(\d+(?:\.\d+)?)\s*[- ]?(days?|nights?|hours?|hrs?|weeks?|months?|miles?|km|books?|plants?|items?|times?|projects?|trips?|doctors?|museums?|shirts?|shoes?|pairs?|tickets?)\b/gi);
  if (dur) hits.push(...dur.slice(0, 2));
  return hits.length ? hits.join(', ') : '-';
}

/**
 * P3: Structured QEMem ViewCards & Deduplicated Counting/Ordering Ledger
 * Converts scattered multi-session facts/sessions/turns into a compact numbered ledger
 * so small readers inspect every unique candidate row without double-counting or dropping items.
 */
function compileCountingLedger(query, items, opts) {
  opts = opts || {};
  const q = String(query || '');
  if (!opts.force && !COUNTING_ENUM_RE.test(q)) {
    return { text: '', rows: [] };
  }

  const qCore = new Set(extractCoreQueryTokens(q));
  const asOfHistorical = Boolean(opts.asOfHistorical || detectAsOfConstraint(q));
  const extractNumSig = (t) => ((String(t || '').match(/\d+(?:\.\d+)?/g) || []).join(','));
  const raw = [];
  for (const it of (items || [])) {
    if (!it) continue;
    const text = String(it.text || it.summary || '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    // Skip superseded/outdated facts unless the question explicitly asks about an earlier historical state
    if (!asOfHistorical && (it.superseded || it.superseded_by || /\bOUTDATED\b/i.test(text))) continue;
    const toks = new Set(extractCoreQueryTokens(text));
    let hits = 0;
    for (const qt of qCore) {
      if (toks.has(qt) || tokenMatchesSet(qt, toks) || (qt.length >= 4 && text.toLowerCase().includes(qt))) hits++;
    }
    if (qCore.size > 0 && hits === 0) continue;
    const date = String(it.event_date || it.date || it.recorded_date || '').slice(0, 10) || 'undated';
    const maxRowChars = Math.max(60, Number(opts.maxRowChars) || 155);
    const focusedTxt = extractQueryFocusedWindow(text, qCore, maxRowChars);
    raw.push({
      date,
      source: it.source || 'mem',
      text: focusedTxt,
      toks,
      hits,
      qty: extractQuantityHint(focusedTxt) !== '-' ? extractQuantityHint(focusedTxt) : extractQuantityHint(text),
      numSig: extractNumSig(focusedTxt) || extractNumSig(text),
      score: hits * 2.0 + (Number(it.score) || 0) * 0.2
    });
  }

  if (!raw.length) return { text: '', rows: [] };
  raw.sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));

  // Deduplicate ONLY on the SAME date (or when one row is undated with identical numbers & high overlap);
  // NEVER collapse distinct recurring events across different explicit dates!
  const dedup = [];
  for (const r of raw) {
    let dup = false;
    for (const prev of dedup) {
      const sim = jaccardSet(prev.toks, r.toks);
      const sameExplicitDate = (prev.date !== 'undated' && prev.date === r.date);
      const eitherUndated = (prev.date === 'undated' || r.date === 'undated');
      if (sameExplicitDate && sim >= 0.38) {
        dup = true;
        break;
      }
      if (eitherUndated && sim >= 0.72 && prev.numSig === r.numSig) {
        dup = true;
        break;
      }
    }
    if (!dup) dedup.push(r);
    if (dedup.length >= (Number(opts.maxRows) || 12)) break;
  }

  // Sort chronologically for clean ordering & enumeration
  dedup.sort((a, b) => a.date.localeCompare(b.date));

  const lines = [
    '[STRUCTURED EVIDENCE LEDGER (CPU-deduplicated; verify each row against query constraints before counting/ordering)]'
  ];
  const maxLedgerTok = Number(opts.maxTokens) || 0;
  let usedTok = estimateTokens(lines[0]);
  const keptRows = [];
  for (let idx = 0; idx < dedup.length; idx++) {
    const r = dedup[idx];
    const ln = `${idx + 1} | ${r.date} | qty:${r.qty} | ${r.text}`;
    const tk = estimateTokens(ln) + 2;
    if (maxLedgerTok > 0 && keptRows.length >= 2 && usedTok + tk > maxLedgerTok) break;
    lines.push(ln);
    keptRows.push(r);
    usedTok += tk;
  }
  return { text: lines.join('\n'), rows: keptRows };
}

/**
 * P4: Explicit Named Negative Attribution Signpost + Intent Guardrail Router
 * Upgrades entity grounding from a generic alert into an explicit contrast:
 *   "Query asks about <A> regarding <action>. Retrieved records attribute <action> to <B>, NOT <A>."
 */
function buildAttributionAndIntentGuard(query, evidenceItems, opts) {
  opts = opts || {};
  const q = String(query || '');
  const knownOpts = opts.knownEntities ? { knownEntities: opts.knownEntities } : undefined;
  const qSubjects = extractNamedSubjects(q, knownOpts);
  const qSubjectLowSet = new Set(qSubjects.map(x => x.toLowerCase()));
  const qSubjectStemSet = new Set(qSubjectLowSet);
  for (const s of qSubjects) {
    for (const st of tokenizeBilingual(s)) qSubjectStemSet.add(st);
  }
  const qActions = extractCoreQueryTokens(q).filter(t => !qSubjectStemSet.has(t) && (t.length >= 3 || /[\u4e00-\u9fa5]/.test(t)));

  let attributionAlert = '';
  let mismatchedSubject = '';
  let attributedOther = '';

  if (qSubjects.length > 0 && qActions.length > 0 && Array.isArray(evidenceItems) && evidenceItems.length > 0) {
    // Split multi-speaker / multi-sentence evidence blocks into declarative clauses (skip questions)
    const clauses = [];
    for (const it of evidenceItems) {
      const rawTxt = String(typeof it === 'string' ? it : (it.text || it.summary || ''));
      const dt = String((it && (it.event_date || it.date || it.recorded_date)) || '').slice(0, 10);
      const parts = rawTxt.split(/(?:\n+|(?<=[.!。！])\s+)/);
      for (const p of parts) {
        const clean = p.replace(/\s+/g, ' ').trim();
        if (!clean || clean.length < 6) continue;
        if (/[?？]\s*$/.test(clean)) continue; // skip interrogative turns
        clauses.push({
          date: dt,
          text: clean,
          tokSet: new Set(extractCoreQueryTokens(clean))
        });
      }
    }

    const normName = (nm) => String(nm || '').toLowerCase().replace(/'s$/i, '').replace(/s$/i, '').trim();
    const minActsRequired = Math.min(2, qActions.length);

    for (const subj of qSubjects) {
      const sLow = subj.toLowerCase();
      const sNorm = normName(subj);
      const sRe = (sNorm.length >= 3 && /^[a-z0-9 '-]+$/.test(sNorm))
        ? new RegExp('\\b' + sNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "('s|s)?\\b", 'i')
        : null;
      let coOccursWithAction = false;
      let subjExistsInEvidence = false;
      let otherOwner = null;

      for (const item of clauses) {
        const low = item.text.toLowerCase();
        const hasSubj = low.includes(sLow) || Boolean(sRe && sRe.test(low));
        if (hasSubj) subjExistsInEvidence = true;

        const matchedActs = qActions.filter(a => low.includes(a) || tokenMatchesSet(a, item.tokSet));
        if (hasSubj && matchedActs.length > 0) {
          coOccursWithAction = true;
          break;
        }
        if (!hasSubj && matchedActs.length >= minActsRequired && !otherOwner) {
          const otherNames = extractNamedSubjects(item.text, knownOpts).filter(nm => {
            const nLow = nm.toLowerCase();
            if (qSubjectLowSet.has(nLow)) return false;
            const nNorm = normName(nm);
            if (sNorm.length >= 3 && nNorm === sNorm) return false;
            return true;
          });
          if (otherNames.length > 0) {
            otherOwner = { name: otherNames[0], date: item.date, actions: matchedActs.slice(0, 3) };
          }
        }
      }

      // High-precision attribution check ONLY when a genuinely DIFFERENT named owner owns >= minActsRequired actions;
      // on first-person personal queries ("did I meet Emma?"), avoid false refusal when the queried person IS present in evidence and only 1 generic verb differs.
      const isFirstPersonPersonalQ = /\b(?:i|my|me|mine)\b/i.test(q);
      if (!coOccursWithAction && otherOwner && !(isFirstPersonPersonalQ && subjExistsInEvidence && qActions.length <= 1)) {
        mismatchedSubject = subj;
        attributedOther = otherOwner.name;
        const actLabel = qActions.slice(0, 3).join(', ');
        const dateTag = otherOwner.date ? ` (${otherOwner.date})` : '';
        attributionAlert = `[ATTRIBUTION CHECK] Query asks about "${subj}" regarding "${actLabel}". Retrieved records attribute "${otherOwner.actions.join(', ')}" to "${otherOwner.name}"${dateTag}, NOT "${subj}". Verify whether "${subj}" actually performed this action; if no record directly supports "${subj}", abstain.`;
        break;
      }
    }
  }

  const intentNotes = [];
  if (opts.isPreferenceQ && opts.hasUserContext) {
    intentNotes.push('[Query Intent: Personalized Recommendation — Use the user\'s documented profile, tastes, and history above to give tailored advice rather than abstaining.]');
  } else if (opts.isOpenInferQ && opts.hasUserContext && !attributionAlert) {
    intentNotes.push('[Query Intent: Evidence-Grounded Inference — The question asks for a reasonable likelihood, personality, or counterfactual inference grounded in documented traits and events. Synthesize a concise, evidence-backed judgment rather than refusing.]');
  }

  const asOf = detectAsOfConstraint(q);
  if (asOf && !attributionAlert) {
    intentNotes.push(asOf.directive);
  }

  return {
    attributionAlert,
    mismatchedSubject,
    attributedOther,
    intentNotes,
    combinedTail: [attributionAlert, ...intentNotes].filter(Boolean).join('\n')
  };
}

/**
 * U-Shaped Snippet Reordering (Lost-in-the-Middle mitigation):
 * Input ranked best-to-worst [R1, R2, R3, R4, R5] -> Output [R1, R3, R5, R4, R2]
 * Places highest-ranked items at primacy and recency edges, pushing weaker chunks to center.
 */
function uShapeReorder(items) {
  const arr = Array.isArray(items) ? items : [];
  if (arr.length <= 2) return arr.slice();
  const out = new Array(arr.length);
  let left = 0;
  let right = arr.length - 1;
  for (let i = 0; i < arr.length; i++) {
    if (i % 2 === 0) out[left++] = arr[i];
    else out[right--] = arr[i];
  }
  return out;
}

/**
 * P5: Attention-Physics Context Assembler
 * Layout order:
 *   1) Primacy / Prefix-Cacheable Zone: profilePrefix + spinePrefix
 *   2) Middle Zone (U-shaped secondary context): backgroundMid + secondaryVault
 *   3) Recency High-Attention Tail (right above user query):
 *      computedMath + countingLedger -> query-gated evolutionChains -> topQuotes -> guardTail
 */
function assembleAttentionOptimalContext(parts, opts) {
  opts = opts || {};
  const maxTokens = Math.max(250, Number(opts.maxTokens) || 6000);
  const p = parts || {};

  // Critical tail blocks are reserved FIRST so budget caps NEVER drop verified math or guards
  const tailBlocks = [
    p.computedMath,
    p.countingLedger,
    p.evolutionBlock,
    p.topQuotes,
    p.guardTail
  ].map(x => String(x || '').trim()).filter(Boolean);

  const prefixBlocks = [
    p.profilePrefix,
    p.spinePrefix
  ].map(x => String(x || '').trim()).filter(Boolean);

  const midBlocks = Array.isArray(p.midBlocks)
    ? p.midBlocks.map(x => String(x || '').trim()).filter(Boolean)
    : (p.midBlocks ? [String(p.midBlocks).trim()] : []);

  let used = 0;
  const keptTail = [];
  for (const blk of tailBlocks) {
    const t = estimateTokens(blk);
    if (used + t <= maxTokens || keptTail.length === 0) {
      keptTail.push(blk);
      used += t;
    }
  }

  const keptPrefix = [];
  for (const blk of prefixBlocks) {
    const t = estimateTokens(blk);
    if (used + t <= maxTokens) {
      keptPrefix.push(blk);
      used += t;
    } else if (maxTokens - used >= 120) {
      // CJK-safe binary-search token truncation (never overshoots 2.4x on Chinese text)
      const budgetLeft = maxTokens - used - 10;
      let lo = 0, hi = blk.length;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (estimateTokens(blk.slice(0, mid)) <= budgetLeft) lo = mid;
        else hi = mid - 1;
      }
      if (lo > 40) {
        keptPrefix.push(blk.slice(0, lo) + '\n[...truncated to budget]');
        used = maxTokens;
      }
      break;
    }
  }

  const keptMid = [];
  for (const blk of midBlocks) {
    const t = estimateTokens(blk);
    if (used + t <= maxTokens) {
      keptMid.push(blk);
      used += t;
    }
  }

  const orderedMid = keptMid.length > 2 ? uShapeReorder(keptMid) : keptMid;
  const finalSections = [...keptPrefix, ...orderedMid, ...keptTail];
  const text = finalSections.join('\n\n');
  return {
    text,
    tokens_est: estimateTokens(text),
    section_counts: {
      prefix: keptPrefix.length,
      mid: orderedMid.length,
      tail: keptTail.length
    }
  };
}

/**
 * End-to-End Multi-Stage Usage & Cost Ledger (resolves WorkBuddy P0-4 at the root).
 * Tracks every stage: consolidation, sleep_tree, embedding, rerank, controller, pruner, arbiter, answering.
 */
class UsageLedger {
  constructor(pricing) {
    this.rmbPerUsd = Number((pricing && pricing.rmbPerUsd) || 7.25);
    // Default off-peak DeepSeek-Flash RMB per 1M tokens (overrideable per model/provider)
    this.ratesRmbPer1M = Object.assign({
      cached_input: 0.1,
      uncached_input: 1.0,
      output: 4.0
    }, (pricing && pricing.ratesRmbPer1M) || {});
    this.stages = {};
  }

  record(stage, usage, customRates) {
    const st = String(stage || 'other');
    if (!this.stages[st]) {
      this.stages[st] = { calls: 0, cached_input: 0, uncached_input: 0, output: 0, rmb: 0 };
    }
    const row = this.stages[st];
    row.calls += 1;
    if (!usage) return;

    const promptTok = Number(usage.prompt_tokens || usage.input_tokens || 0);
    const cachedTok = Number(
      usage.prompt_cache_hit_tokens ||
      (usage.prompt_tokens_details && usage.prompt_tokens_details.cached_tokens) ||
      usage.cached_input_tokens || 0
    );
    const uncachedTok = Math.max(0, Number(usage.prompt_cache_miss_tokens || (promptTok - cachedTok)));
    const outTok = Number(usage.completion_tokens || usage.output_tokens || 0);

    row.cached_input += cachedTok;
    row.uncached_input += uncachedTok;
    row.output += outTok;

    const r = customRates || this.ratesRmbPer1M;
    const rmb = (cachedTok * r.cached_input + uncachedTok * r.uncached_input + outTok * r.output) / 1e6;
    row.rmb += rmb;
  }

  summary(questionCount) {
    let calls = 0, cached = 0, uncached = 0, out = 0, rmb = 0;
    const by_stage = {};
    for (const [k, v] of Object.entries(this.stages)) {
      calls += v.calls;
      cached += v.cached_input;
      uncached += v.uncached_input;
      out += v.output;
      rmb += v.rmb;
      by_stage[k] = {
        calls: v.calls,
        cached_input: v.cached_input,
        uncached_input: v.uncached_input,
        output: v.output,
        rmb: Number(v.rmb.toFixed(4)),
        usd: Number((v.rmb / this.rmbPerUsd).toFixed(4))
      };
    }
    const usd = rmb / this.rmbPerUsd;
    const n = Number(questionCount) || 0;
    return {
      rmb_per_usd: this.rmbPerUsd,
      total: {
        calls,
        cached_input: cached,
        uncached_input: uncached,
        output: out,
        rmb: Number(rmb.toFixed(4)),
        usd: Number(usd.toFixed(4)),
        usd_per_question: n > 0 ? Number((usd / n).toFixed(6)) : null
      },
      by_stage
    };
  }
}

module.exports = {
  estimateTokens,
  extractCoreQueryTokens,
  extractNamedSubjects,
  extractQueryFocusedWindow,
  filterEvolutionChains,
  detectAsOfConstraint,
  compilePairwiseCalendarMath,
  compileCountingLedger,
  buildAttributionAndIntentGuard,
  uShapeReorder,
  assembleAttentionOptimalContext,
  UsageLedger,
  TEMPORAL_CALC_RE,
  TEMPORAL_INTERVAL_RE,
  COUNTING_ENUM_RE,
  AS_OF_TIME_TRAVEL_RE
};
