In the previous message, the downloadable file tool (file_gen) wasn't loaded in this environment—which is why no attachment appeared.

Here is the complete, updated README.md directly below so you can copy it straight into ~/Desktop/brief-ready/README.md:

# BriefReady — Zero-Assumption Project Brief Auditor

**Live Deployed App:** [https://briefready-e8r.pages.dev/](https://briefready-e8r.pages.dev/)  
**Source Repository:** [https://github.com/shreyu2/briefready](https://github.com/shreyu2/briefready)  
**Team:** Team Synex — TryHackingMe Hackathon (Round 2: The Build)

**BriefReady** turns messy, ambiguous client emails, Slack messages, and DMs into a grounded, fact-only project brief, a categorized scope audit (`Confirmed` / `Unclear` / `Missing`), an interactive deliverables checklist, and channel-tuned clarifying questions — **with zero logins, zero database dependencies, and zero hallucinations**.

---

## Core Features (Round 2 Working MVP)

1. **Instant Split-Screen Workspace (`src/App.jsx`):**
   - Opens directly into the functional product in any browser or incognito window with zero sign-in walls or API key blockers.
   - Includes **3 one-click Sample Presets** (Vague Chat, Partial Scope Email, Ambiguous App DM), `Cmd/Ctrl + Enter` instant keyboard analysis, and automatic `localStorage` persistence.
2. **Annotated Source View & Click-to-Highlight Quote Anchors (`src/components/SourcePane.jsx`):**
   - Highlights verbatim `Confirmed` facts in emerald and `Unclear` subjective phrasing in amber directly inside the client's original text.
   - Clicking any audit card on the right smoothly scrolls to and pulse-highlights the exact matching substring in the left source pane.
   - Includes a **Vague Wording Detector** explaining why subjective terms (e.g., *"modern"*, *"quickly"*, *"around"*, *"keep the design simple"*) create scope traps.
3. **6-Dimension Requirement Audit (`src/components/AuditTab.jsx`):**
   - Audits **Deliverables & Pages**, **Core Features**, **Timeline & Deadline**, **Content & Asset Ownership**, **Budget & Constraints**, and **Definition of Done / Tech Stack**, separating `Confirmed`, `Unclear`, and `Missing` items with status filters.
4. **Fact-Only Editable Brief & Deliverables Checklist (`src/components/BriefTab.jsx`):**
   - Strictly populates brief fields only from verified `Confirmed` items; every unresolved, hedged, or absent field defaults explicitly to **`To be confirmed`**.
   - Supports inline editing of all brief fields, checking/editing/adding/deleting deliverables checklist items, and one-click **Copy Brief (Markdown)**.
5. **Prioritized, Channel-Tuned Client Questions (`src/components/QuestionsTab.jsx`):**
   - Generates blocker-ranked clarifying questions targeting `Missing` and `Unclear` items, with inline editing, a **WhatsApp / Slack** vs. **Email (Formal)** format toggle, and one-click **Copy Questions**.

---

## Repository & System Architecture

```text
├── scripts/
│   └── verify-extraction.mjs # Automated Node assertion suite (`npm test`) for presets, fallback, & substring guardrail
└── src/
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
    │   ├── SourcePane.jsx     # Left pane: Editable textarea (Cmd/Ctrl+Enter), Annotated Source View, click-to-highlight anchors, Vague Wording Detector
    │   ├── AuditTab.jsx       # Tab 1: Requirement Audit across 6 dimensions with clickable quote pills
    │   ├── BriefTab.jsx       # Tab 2: Fact-only inline-editable brief ("To be confirmed" strict grounding) & interactive checklist
    │   ├── QuestionsTab.jsx   # Tab 3: Blocker-ranked clarifying questions with WhatsApp/Slack & Email formats
    │   └── SettingsDrawer.jsx # Optional, non-blocking settings drawer for user-supplied LLM API keys
    └── App.jsx                # Split-screen workspace with localStorage persistence


Anti-Hallucination Substring Guardrail (src/utils/verifier.js)

Whether extraction is performed by the deterministic rule engine or an optional LLM, every result passes through verifyAnalysis(rawAnalysis, rawText):

1. Verbatim Quote Verification:
  ⚬ Every item labeled Confirmed or Unclear must include an exactQuote string.
  ⚬ The verifier runs a deterministic case-insensitive substring check:
    rawText.toLowerCase().includes(exactQuote.toLowerCase())
    
  ⚬ If exactQuote is empty or does not exist verbatim in the pasted input text, the item is automatically downgraded to Missing and its brief value is reset to "To be confirmed".
2. Strict Grounding in Fact-Only Brief:
  ⚬ Fields in the Fact-Only Brief (Project Goal, Target Pages / Screens, Confirmed Features, Timeline / Deadline, Content Provider, Budget / Constraints, Definition of Done) may only be populated when backed by a verified Confirmed audit item.
  ⚬ Any unresolved, subjective/hedged (Unclear), or absent (Missing) dimension is explicitly set to "To be confirmed".
3. Checklist Grounding:
  ⚬ Deliverables checklist items without a verified verbatim quote are automatically prefixed with [TBC] and marked pending confirmation.

Technology Stack & AI / Tooling Disclosures

In accordance with TryHackingMe Hackathon submission guidelines, all frameworks, runtime engines, and AI development tools used in this project are disclosed below:

Runtime Stack

⚬ Frontend & Build: React 19, Vite, Tailwind CSS, Lucide React icons.
⚬ State & Storage: Client-side React state with browser localStorage persistence (no external database or authentication provider).
⚬ Testing & Verification: Zero-dependency Node assertion suite (npm test via scripts/verify-extraction.mjs).
⚬ Hosting: Cloudflare Pages (https://briefready-e8r.pages.dev/).

Dual-Mode Extraction Engine (src/services/analyzer.js)

1. Deterministic Rule-Based Engine (Default / Zero-Key Mode — src/services/ruleEngine.js):
  ⚬ Runs 100% client-side in JavaScript using curated regex patterns, span-overlap deduplication, quantifier/hedging detectors, and a subjective-wording scope-trap dictionary.
  ⚬ Requires zero API keys and guarantees deterministic, zero-latency execution in incognito browsers or offline environments.
2. Optional Primary AI Mode (src/services/analyzer.js):
  ⚬ Supports optional structured JSON extraction (temperature: 0, 12s timeout) via Google Gemini (gemini-2.0-flash) or OpenAI-compatible endpoints when VITE_LLM_API_KEY is supplied or entered in the non-blocking Engine drawer.
  ⚬ Automatically falls back to the deterministic engine if no key is configured or if an API call fails/times out.

Development AI Tooling Disclosure

⚬ All product code, architecture, and documentation were authored during the official Round 2 build window (Dec 10–13, 2026).
⚬ Google Antigravity and Gemini were used as AI coding and architectural assistants for scaffolding, regex edge-case refinement, and documentation review, with all outputs manually tested and verified by the team.

Planned Round 3 Improvements (Non-Cosmetic)

1. Client Reply Re-Scan & Diff Reconciliation: Paste a client's follow-up reply alongside the existing brief to automatically resolve matching "To be confirmed" fields into verified Confirmed items while highlighting remaining blockers.
2. Scope-vs-Timeline Contradiction Detector: Rule and semantic conflict detection that flags internal contradictions inside a single client request (e.g., multi-platform app + payments paired with an "ASAP" or 48-hour deadline).
3. Domain-Specific Scoping Profiles & Multi-Format Export: Specialized missing-decision checklists (Web App, Mobile App, E-Commerce, UI/UX Redesign) paired with structured JSON/PDF export and a brief readiness score.

Local Development & Verification

npm install
npm run dev


Run automated extraction & guardrail assertions, linting, and production build:

npm test
npm run lint
npm run build


Optional environment variables for AI mode (never required):

VITE_LLM_API_KEY=your_key_here
VITE_LLM_PROVIDER=gemini   # or "openai"
VITE_LLM_MODEL=gemini-2.0-flash



Copy the block above into `~/Desktop/brief-ready/README.md` and push it to `main`:

```bash
cd ~/Desktop/brief-ready
git add README.md
git commit -m "docs: update README with keyboard shortcut and automated test suite"
git push origin main