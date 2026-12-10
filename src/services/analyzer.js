import { AUDIT_CATEGORIES, BRIEF_FIELD_DEFINITIONS } from '../data/presets.js';
import { verifyAnalysis } from '../utils/verifier.js';
import { runDeterministicAnalysis } from './ruleEngine.js';

const SYSTEM_PROMPT = `You are BriefReady, a zero-assumption project brief auditor.
Extract structured project scope facts strictly from the client's raw request.
CRITICAL RULES:
1. Classify each item across the 6 categories:
   - "deliverables" (Deliverables & Pages)
   - "features" (Core Features)
   - "timeline" (Timeline & Deadline)
   - "content" (Content & Asset Ownership)
   - "budget" (Budget & Constraints)
   - "definition_of_done" (Definition of Done / Tech Stack)
2. Status must be ONLY "Confirmed", "Unclear", or "Missing".
3. Every "Confirmed" or "Unclear" item MUST include an "exactQuote" field containing an EXACT verbatim substring copied from the user's input. Never invent or paraphrase quotes.
4. Any subjective or hedged phrase ("modern", "quickly", "clean", "around $1,200", "if possible", "like Uber", "ASAP", "fast loading") MUST be labeled "Unclear", NEVER "Confirmed".
5. Missing items must have "exactQuote": null and "value": "To be confirmed".
6. In "briefFields", ONLY populate a field if supported by a Confirmed fact; otherwise set it to "To be confirmed".
7. Return valid JSON matching this schema:
{
  "auditItems": [{ "category": "...", "label": "...", "status": "Confirmed|Unclear|Missing", "value": "...", "exactQuote": "...|null", "rationale": "..." }],
  "briefFields": { "projectGoal": "...", "targetPages": "...", "confirmedFeatures": "...", "timeline": "...", "contentProvider": "...", "budget": "...", "definitionOfDone": "..." },
  "checklist": [{ "text": "...", "confirmed": true|false, "exactQuote": "...|null" }],
  "questions": [{ "priority": 1, "categoryLabel": "...", "question": "..." }]
}`;

function extractJsonObject(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callGeminiJson(rawText, apiKey, model = 'gemini-2.0-flash', signal) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: `Client Request:\n"""\n${rawText}\n"""` }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API responded with status ${response.status}`);
  }

  const data = await response.json();
  const contentText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = extractJsonObject(contentText);
  if (!parsed) {
    throw new Error('Gemini returned malformed JSON');
  }
  return parsed;
}

async function callOpenAICompatibleJson(rawText, apiKey, baseUrl, model, signal) {
  const cleanBase = (baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const endpoint = `${cleanBase}/chat/completions`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal,
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Client Request:\n"""\n${rawText}\n"""` },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`LLM API responded with status ${response.status}`);
  }

  const data = await response.json();
  const contentText = data?.choices?.[0]?.message?.content;
  const parsed = extractJsonObject(contentText);
  if (!parsed) {
    throw new Error('LLM returned malformed JSON');
  }
  return parsed;
}

function validateLlmShape(parsed) {
  if (!parsed || typeof parsed !== 'object') return false;
  if (!Array.isArray(parsed.auditItems) || parsed.auditItems.length === 0) return false;
  if (!parsed.briefFields || typeof parsed.briefFields !== 'object') return false;
  const validCatIds = new Set(AUDIT_CATEGORIES.map((c) => c.id));
  const hasAnyValidCat = parsed.auditItems.some((item) => validCatIds.has(item?.category));
  const hasAnyBriefKey = BRIEF_FIELD_DEFINITIONS.some((f) => f.key in parsed.briefFields);
  return hasAnyValidCat && hasAnyBriefKey;
}

/**
 * Dual-Mode Extraction Engine:
 * 1. Primary AI Mode (if VITE_LLM_API_KEY or user-supplied key is present) at temperature 0.
 * 2. Deterministic Rule-Based Fallback Engine (always works out-of-the-box with zero keys).
 * Both modes pass through the Anti-Hallucination Substring Guardrail (`verifyAnalysis`).
 */
export async function analyzeClientRequest(rawText, optionalSettings = {}) {
  const envKey = import.meta.env?.VITE_LLM_API_KEY?.trim() || '';
  const userKey = optionalSettings?.apiKey?.trim() || '';
  const activeKey = userKey || envKey;

  const provider = optionalSettings?.provider || import.meta.env?.VITE_LLM_PROVIDER || 'gemini';
  const model =
    optionalSettings?.model ||
    import.meta.env?.VITE_LLM_MODEL ||
    (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.0-flash');
  const baseUrl = optionalSettings?.baseUrl || import.meta.env?.VITE_LLM_BASE_URL || 'https://api.openai.com/v1';

  if (activeKey) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const llmPayload =
        provider === 'openai'
          ? await callOpenAICompatibleJson(rawText, activeKey, baseUrl, model, controller.signal)
          : await callGeminiJson(rawText, activeKey, model, controller.signal);

      clearTimeout(timeoutId);

      if (validateLlmShape(llmPayload)) {
        const verified = verifyAnalysis({ ...llmPayload, engineUsed: 'ai-verified' }, rawText);
        return {
          ...verified,
          fallbackReason: null,
        };
      }
      throw new Error('AI response did not match expected audit schema');
    } catch (err) {
      clearTimeout(timeoutId);
      const deterministic = runDeterministicAnalysis(rawText);
      const verified = verifyAnalysis(deterministic, rawText);
      return {
        ...verified,
        fallbackReason: err?.name === 'AbortError' ? 'AI request timed out — used deterministic engine' : `AI fallback triggered (${err.message})`,
      };
    }
  }

  const deterministic = runDeterministicAnalysis(rawText);
  const verified = verifyAnalysis(deterministic, rawText);
  return {
    ...verified,
    fallbackReason: null,
  };
}
