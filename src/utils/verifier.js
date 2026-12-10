import { AUDIT_CATEGORIES, BRIEF_FIELD_DEFINITIONS, VAGUE_TERMS_DICTIONARY } from '../data/presets.js';

export const TBC_VALUE = 'To be confirmed';

const VALID_STATUSES = new Set(['Confirmed', 'Unclear', 'Missing']);
const VALID_CATEGORIES = new Set(AUDIT_CATEGORIES.map((c) => c.id));

/**
 * Deterministic Anti-Hallucination Substring Guardrail.
 * Checks whether `exactQuote` exists verbatim (case-insensitive) in `rawText`.
 * If found, returns the exact casing slice from `rawText`; otherwise returns null.
 */
export function findVerbatimQuote(rawText, exactQuote) {
  if (typeof rawText !== 'string' || typeof exactQuote !== 'string') {
    return null;
  }
  const trimmed = exactQuote.trim();
  if (!trimmed) {
    return null;
  }

  const lowerRaw = rawText.toLowerCase();
  const lowerQuote = trimmed.toLowerCase();

  if (!lowerRaw.includes(lowerQuote)) {
    return null;
  }

  const idx = lowerRaw.indexOf(lowerQuote);
  return rawText.slice(idx, idx + trimmed.length);
}

/**
 * Detects subjective / ambiguous wording directly in rawText.
 */
export function detectVagueWording(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];

  const matches = [];
  const seenOffsets = new Set();

  for (const entry of VAGUE_TERMS_DICTIONARY) {
    const regex = new RegExp(entry.pattern.source, entry.pattern.flags);
    let match;
    while ((match = regex.exec(rawText)) !== null) {
      const start = match.index;
      const matchedText = match[0];
      const key = `${start}:${matchedText.toLowerCase()}`;
      if (!seenOffsets.has(key)) {
        seenOffsets.add(key);
        matches.push({
          id: `vague-${start}-${entry.term.replace(/\s+/g, '-')}`,
          term: entry.term,
          matchedText,
          start,
          end: start + matchedText.length,
          trap: entry.trap,
          clarification: entry.clarification,
        });
      }
    }
  }

  return matches.sort((a, b) => a.start - b.start);
}

/**
 * Normalizes and verifies an extraction result (whether from LLM or Rule Engine)
 * against `rawText`. Any `Confirmed` or `Unclear` item without a verbatim substring
 * in `rawText` is automatically downgraded to `Missing` with `"To be confirmed"`.
 */
export function verifyAnalysis(rawAnalysis, rawText) {
  const safeRawText = typeof rawText === 'string' ? rawText : '';
  const sourceItems = Array.isArray(rawAnalysis?.auditItems) ? rawAnalysis.auditItems : [];

  let verifiedQuotes = 0;
  let downgradedCount = 0;
  const downgradedLabels = [];

  const verifiedAuditItems = sourceItems.map((item, idx) => {
    const category = VALID_CATEGORIES.has(item?.category) ? item.category : 'deliverables';
    const rawStatus = VALID_STATUSES.has(item?.status) ? item.status : 'Missing';
    const label = typeof item?.label === 'string' && item.label.trim() ? item.label.trim() : `Requirement ${idx + 1}`;
    const id = item?.id || `audit-${category}-${idx}`;

    if (rawStatus === 'Confirmed' || rawStatus === 'Unclear') {
      const verbatim = findVerbatimQuote(safeRawText, item?.exactQuote);
      if (!verbatim) {
        downgradedCount += 1;
        downgradedLabels.push(label);
        return {
          id,
          category,
          label,
          status: 'Missing',
          value: TBC_VALUE,
          exactQuote: null,
          rationale:
            'Downgraded by anti-hallucination guardrail: extracted quote was not found verbatim in the client request.',
          downgradedFrom: rawStatus,
        };
      }

      verifiedQuotes += 1;
      return {
        id,
        category,
        label,
        status: rawStatus,
        value:
          typeof item?.value === 'string' && item.value.trim()
            ? item.value.trim()
            : rawStatus === 'Confirmed'
              ? verbatim
              : TBC_VALUE,
        exactQuote: verbatim,
        rationale: typeof item?.rationale === 'string' ? item.rationale.trim() : '',
        downgradedFrom: null,
      };
    }

    return {
      id,
      category,
      label,
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale:
        typeof item?.rationale === 'string' && item.rationale.trim()
          ? item.rationale.trim()
          : 'Not specified in the client request.',
      downgradedFrom: null,
    };
  });

  // Ensure every one of the 6 categories has at least one audit item
  for (const cat of AUDIT_CATEGORIES) {
    const hasCategoryItem = verifiedAuditItems.some((item) => item.category === cat.id);
    if (!hasCategoryItem) {
      verifiedAuditItems.push({
        id: `audit-${cat.id}-missing-default`,
        category: cat.id,
        label: cat.label,
        status: 'Missing',
        value: TBC_VALUE,
        exactQuote: null,
        rationale: `No verified details provided for ${cat.label.toLowerCase()}.`,
        downgradedFrom: null,
      });
    }
  }

  // Build strictly grounded briefFields:
  // A brief field may ONLY display non-TBC text if supported by a verified Confirmed quote
  // and its category has at least one verified Confirmed item.
  const confirmedByCategory = new Map();
  for (const item of verifiedAuditItems) {
    if (item.status === 'Confirmed') {
      const existing = confirmedByCategory.get(item.category) || [];
      existing.push(item);
      confirmedByCategory.set(item.category, existing);
    }
  }

  const rawBrief = rawAnalysis?.briefFields || {};
  const verifiedBriefFields = {};

  for (const fieldDef of BRIEF_FIELD_DEFINITIONS) {
    const candidate = rawBrief[fieldDef.key];
    const candidateValue =
      typeof candidate === 'string'
        ? candidate.trim()
        : typeof candidate?.value === 'string'
          ? candidate.value.trim()
          : '';
    const candidateQuote =
      typeof candidate === 'object' && candidate !== null ? candidate.exactQuote : null;

    const confirmedItemsForCat = confirmedByCategory.get(fieldDef.category) || [];

    if (!candidateValue || candidateValue.toLowerCase() === TBC_VALUE.toLowerCase()) {
      verifiedBriefFields[fieldDef.key] = TBC_VALUE;
      continue;
    }

    // If a supporting quote was explicitly passed, verify it verbatim; otherwise require
    // at least one verified Confirmed audit item in that category.
    if (candidateQuote) {
      const verifiedFieldQuote = findVerbatimQuote(safeRawText, candidateQuote);
      if (verifiedFieldQuote && confirmedItemsForCat.length > 0) {
        verifiedBriefFields[fieldDef.key] = candidateValue;
      } else {
        verifiedBriefFields[fieldDef.key] = TBC_VALUE;
      }
    } else if (confirmedItemsForCat.length > 0) {
      verifiedBriefFields[fieldDef.key] = candidateValue;
    } else {
      verifiedBriefFields[fieldDef.key] = TBC_VALUE;
    }
  }

  // Verify checklist items (preserve Confirmed vs [TBC] markers)
  const rawChecklist = Array.isArray(rawAnalysis?.checklist) ? rawAnalysis.checklist : [];
  const verifiedChecklist = rawChecklist
    .filter((entry) => entry && typeof entry.text === 'string' && entry.text.trim())
    .map((entry, index) => {
      const isConfirmed = Boolean(entry.confirmed);
      if (isConfirmed && entry.exactQuote) {
        const verbatim = findVerbatimQuote(safeRawText, entry.exactQuote);
        if (!verbatim) {
          return {
            id: entry.id || `chk-${index}`,
            text: `[TBC] ${entry.text.replace(/^\[TBC\]\s*/i, '').trim()}`,
            confirmed: false,
            checked: false,
            exactQuote: null,
          };
        }
        return {
          id: entry.id || `chk-${index}`,
          text: entry.text.trim(),
          confirmed: true,
          checked: Boolean(entry.checked),
          exactQuote: verbatim,
        };
      }

      if (isConfirmed && !entry.exactQuote) {
        // Without a quote, treat as unconfirmed [TBC]
        return {
          id: entry.id || `chk-${index}`,
          text: entry.text.startsWith('[TBC]') ? entry.text.trim() : `[TBC] ${entry.text.trim()}`,
          confirmed: false,
          checked: false,
          exactQuote: null,
        };
      }

      return {
        id: entry.id || `chk-${index}`,
        text: entry.text.startsWith('[TBC]') ? entry.text.trim() : `[TBC] ${entry.text.trim()}`,
        confirmed: false,
        checked: Boolean(entry.checked),
        exactQuote: null,
      };
    });

  const vagueTerms = detectVagueWording(safeRawText);

  const questions = Array.isArray(rawAnalysis?.questions)
    ? rawAnalysis.questions
        .filter((q) => q && typeof q.question === 'string' && q.question.trim())
        .slice(0, 6)
        .map((q, idx) => ({
          id: q.id || `q-${idx + 1}`,
          priority: typeof q.priority === 'number' ? q.priority : idx + 1,
          categoryLabel: q.categoryLabel || 'Scope Clarification',
          question: q.question.trim(),
        }))
    : [];

  return {
    auditItems: verifiedAuditItems,
    briefFields: verifiedBriefFields,
    checklist: verifiedChecklist,
    questions,
    vagueTerms,
    verificationReport: {
      verifiedQuotes,
      downgradedCount,
      downgradedLabels,
    },
    engineUsed: rawAnalysis?.engineUsed || 'deterministic',
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Splits `rawText` into non-overlapping plain and highlighted segments
 * so Annotated Source View can highlight Confirmed (green) and Unclear (amber) spans
 * and attach DOM anchor ids for click-to-highlight scrolling.
 */
export function buildAnnotatedSegments(rawText, auditItems = []) {
  if (!rawText) return [];

  const lowerRaw = rawText.toLowerCase();
  const candidates = [];

  for (const item of auditItems) {
    if ((item.status === 'Confirmed' || item.status === 'Unclear') && item.exactQuote) {
      const idx = lowerRaw.indexOf(item.exactQuote.toLowerCase());
      if (idx !== -1) {
        candidates.push({
          start: idx,
          end: idx + item.exactQuote.length,
          status: item.status,
          itemId: item.id,
          label: item.label,
          exactQuote: rawText.slice(idx, idx + item.exactQuote.length),
        });
      }
    }
  }

  // Sort by earliest start, then prefer longer spans; Confirmed beats Unclear on exact tie
  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (b.end - b.start !== a.end - a.start) return b.end - b.start - (a.end - a.start);
    return a.status === 'Confirmed' ? -1 : 1;
  });

  // Resolve overlaps deterministically by tracking cursor
  const accepted = [];
  let cursor = 0;

  for (const span of candidates) {
    if (span.start >= cursor) {
      accepted.push({
        ...span,
        itemIds: [span.itemId],
      });
      cursor = span.end;
    } else if (accepted.length > 0) {
      // Attach additional itemId to the overlapping accepted span if it references the same region
      const prev = accepted[accepted.length - 1];
      if (span.start < prev.end && span.end > prev.start) {
        prev.itemIds.push(span.itemId);
      }
    }
  }

  const segments = [];
  let pos = 0;

  for (const span of accepted) {
    if (span.start > pos) {
      segments.push({
        type: 'text',
        text: rawText.slice(pos, span.start),
        key: `txt-${pos}`,
      });
    }
    segments.push({
      type: 'highlight',
      text: rawText.slice(span.start, span.end),
      status: span.status,
      itemIds: span.itemIds,
      primaryItemId: span.itemId,
      label: span.label,
      key: `hl-${span.start}-${span.end}`,
    });
    pos = span.end;
  }

  if (pos < rawText.length) {
    segments.push({
      type: 'text',
      text: rawText.slice(pos),
      key: `txt-${pos}`,
    });
  }

  return segments;
}
