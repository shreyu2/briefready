# BriefReady — Zero-Assumption Project Brief Auditor

**BriefReady** turns messy, ambiguous client emails, Slack messages, and DMs into a grounded, fact-only project brief, a categorized scope audit (`Confirmed` / `Unclear` / `Missing`), and channel-tuned clarifying questions — **with zero logins, zero database dependencies, and zero hallucinations**.

---

## Core Architecture

```
src/
├── data/
│   └── presets.js         # 3 quick-load sample presets, 6 audit categories, & vague-wording dictionary
├── services/
│   ├── analyzer.js        # Dual-mode extraction orchestrator (Optional AI JSON mode -> Deterministic fallback)
│   └── ruleEngine.js      # Zero-key deterministic JavaScript NLP/regex extraction engine
├── utils/
│   ├── verifier.js        # Anti-Hallucination Substring Guardrail + annotated text segmenter
│   └── formatters.js      # Markdown brief exporter & channel-tuned (WhatsApp/Slack vs Email) question formatter
├── components/
│   ├── Header.jsx         # Top bar with Quick-Load Sample Presets, Analyze Request CTA, Clear, & Engine drawer trigger
│   ├── SourcePane.jsx     # Left pane: Editable textarea, Annotated Source View, click-to-highlight anchors, Vague Wording Detector
│   ├── AuditTab.jsx       # Tab 1: Requirement Audit across 6 dimensions with clickable quote pills
│   ├── BriefTab.jsx       # Tab 2: Fact-only inline-editable brief ("To be confirmed" strict grounding) & interactive checklist
│   ├── QuestionsTab.jsx   # Tab 3: Blocker-ranked clarifying questions with WhatsApp/Slack & Email formats
│   └── SettingsDrawer.jsx # Optional, non-blocking settings drawer for user-supplied LLM API keys
└── App.jsx                # Split-screen workspace with localStorage persistence
```

---

## Dual-Mode Extraction & AI / Rule-Based Disclosure

BriefReady uses a **Dual-Mode Extraction Engine** (`src/services/analyzer.js`):

1. **Deterministic Rule-Based Engine (Default / Zero-Key Mode)** — `src/services/ruleEngine.js`:
   - Runs **100% client-side in JavaScript** using curated regex patterns, quantifier/hedging detectors, and a subjective-wording scope-trap dictionary (`src/data/presets.js`).
   - Requires **zero API keys** and works immediately in any browser, including incognito windows or offline environments.
2. **Optional Primary AI Mode** — `src/services/analyzer.js`:
   - If `VITE_LLM_API_KEY` is configured at build time (or a user optionally pastes an API key into the non-blocking **Engine** drawer), BriefReady calls a Gemini or OpenAI-compatible JSON endpoint at `temperature: 0` with a 12-second timeout.
   - If no key is configured, or if an API call fails, times out, or returns malformed JSON, BriefReady seamlessly falls back to the deterministic engine.

---

## Anti-Hallucination Substring Guardrail (`src/utils/verifier.js`)

Whether extraction is performed by the deterministic rule engine or an optional LLM, **every result passes through `verifyAnalysis(rawAnalysis, rawText)`**:

1. **Verbatim Quote Verification:**
   - Every item labeled `Confirmed` or `Unclear` must include an `exactQuote` string.
   - The verifier runs a deterministic substring check:
     ```js
     rawText.toLowerCase().includes(exactQuote.toLowerCase())
     ```
   - If `exactQuote` is empty or does not exist verbatim in the pasted input text, the item is **automatically downgraded to `Missing`** and its value is reset to `"To be confirmed"`.
2. **Strict Grounding in Fact-Only Brief:**
   - Fields in the Fact-Only Brief (`Project Goal`, `Target Pages / Screens`, `Confirmed Features`, `Timeline / Deadline`, `Content Provider`, `Budget / Constraints`, `Definition of Done`) may **only** be populated when backed by a verified `Confirmed` audit item.
   - Any unresolved, subjective/hedged (`Unclear`), or absent (`Missing`) dimension is explicitly set to `"To be confirmed"`.
3. **Checklist Grounding:**
   - Deliverables checklist items without a verified verbatim quote are automatically prefixed with `[TBC]` and marked pending confirmation.

---

## Local Development

```bash
npm install
npm run dev
```

Optional environment variables for AI mode (never required):

```bash
VITE_LLM_API_KEY=your_key_here
VITE_LLM_PROVIDER=gemini   # or "openai"
VITE_LLM_MODEL=gemini-2.0-flash
```

Verify linting and production build:

```bash
npm run lint
npm run build
```
