# BriefReady — Zero-Assumption Project Brief & Scope Auditor

> **Live Demo:** https://briefready-e8r.pages.dev/  
> **Public Repository:** https://github.com/shreyu2/briefready  
> **Team:** Synex | **Track:** Freelancer / Agency Scope Protection & Requirement Auditing

---

## What BriefReady Solves

Freelancers, solo developers, and agency leads routinely receive messy, incomplete client requests across emails, Slack DMs, and WhatsApp messages (e.g., *"Need a modern website for my local bakery quickly... around $1,200... fast loading"*). Quoting or starting development from ambiguous messages leads to unpaid scope creep, missed asset dependencies, and disputes over subjective promises.

**BriefReady** converts raw client messages into a **100% source-grounded scoping workspace** in one click (or `Cmd/Ctrl + Enter`):

1. **Summary (Default Landing Tab):**
   * Computes a grounded **Scope Readiness Score** (`Ready to Quote`, `Partial Scope — Clarify Before Quoting`, or `High Risk — Discovery Required`) strictly from verified audit items.
   * **Freelancer Margin & Timeline Protections:** Automatically detects commercial traps such as multi-page copywriting inside soft budgets, client-supplied assets tied to fixed deadlines, and dual-platform (`iOS and Android`) scope multipliers.
   * **Recommended SOW Defense Clauses:** Maps subjective client wording (`"fast loading"`, `"modern"`, `"look clean"`, `"keep it simple"`, `"around"`) to one-click copyable Statement of Work acceptance clauses (e.g., Google Lighthouse Desktop score $\ge$ 90 at handoff).
   * **Verified Scope Snapshot vs. Open Blockers:** Separates confirmed deliverables (including paid agency copywriting) from unresolved `"To be confirmed"` fields.

2. **Requirement Audit (3-Tier Classification + Source Anchoring):**
   * Classifies every requirement across 6 core dimensions (*Deliverables & Pages*, *Core Features*, *Timeline & Deadline*, *Content & Asset Ownership*, *Budget & Constraints*, *Definition of Done / Tech Stack*) into **Confirmed**, **Unclear**, or **Missing**.
   * Clicking any `Confirmed` or `Unclear` card highlights and scrolls directly to the exact verbatim substring inside the **Annotated Source View** on the left.

3. **Fact-Only Brief & Checklist:**
   * Auto-populates a structured project brief where any unconfirmed field explicitly defaults to **`To be confirmed`**—never guessed.
   * Includes an inline-editable **Scope Readiness Checklist** with one-click Markdown export (`Copy Brief`).

4. **Client Questions & Ready-to-Send Reply Builder:**
   * Ranks clarifying questions by blocker priority (`1. Core Scope` $\rightarrow$ `2. Timeline` $\rightarrow$ `3. Content` $\rightarrow$ `4. Budget` $\rightarrow$ `5. Definition of Done`).
   * Generates a complete **Ready-to-Send Client Reply** (formatted for **WhatsApp / Slack** or formal **Email**) that recaps verified facts before asking the prioritized questions.

---

## Architecture & Anti-Hallucination Guardrail

* **Dual-Mode Extraction Engine (`src/services/analyzer.js` & `src/services/ruleEngine.js`):**
  * **Zero-Key Deterministic NLP Engine (Default):** Runs completely client-side with zero external API keys, zero cold-start latency, and deterministic extraction across all sample presets and custom client messages.
  * **Optional AI JSON Mode:** Supports user-supplied Gemini or OpenAI-compatible API keys at `temperature: 0` with automatic fallback to the deterministic engine on timeout or invalid schema.
* **Substring Verification Guardrail (`src/utils/verifier.js`):**
  * Every `Confirmed` or `Unclear` item must contain an `exactQuote` that exists as an exact case-insensitive substring inside the raw client text. Any ungrounded or fabricated quote is automatically downgraded to `Missing` and its brief field reset to `"To be confirmed"`.
* **Automated Verification Suite (`npm test`):**
  * `scripts/verify-extraction.mjs` verifies all sample presets, minimal/ambiguous inputs (`"hello"`), and fabricated-quote downgrading.

---

## Local Setup & Verification

```bash
git clone https://github.com/shreyu2/briefready.git
cd briefready
npm install
npm test       # Runs automated extraction & anti-hallucination guardrail assertions
npm run lint   # Runs ESLint checks
npm run build  # Builds production bundle via Vite
npm run dev    # Starts local dev server
```

---

## Tech Stack

* **Frontend:** React 19, Vite 6, Tailwind CSS v4, Lucide React
* **Extraction & Guardrails:** Custom Deterministic NLP / Regex Engine + Substring Verification Layer (`verifyAnalysis`)
* **Persistence & Hosting:** Client-side `localStorage` workspace persistence, deployed on **Cloudflare Pages**

---

## Mandatory AI & Tooling Disclosures

* **Runtime Behavior:** BriefReady operates out-of-the-box using a deterministic JavaScript rule/NLP extraction engine with zero external API calls. Users may optionally configure a Gemini or OpenAI-compatible API key in the **Engine** drawer (`temperature: 0`), with all outputs validated by the local substring verification guardrail.
* **Development Tools:** Built during the hackathon build window using **Google Antigravity** and **Gemini** for code scaffolding, regex/edge-case refinement, and automated test verification.