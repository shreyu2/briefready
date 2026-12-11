export const SAMPLE_PRESETS = [
  {
    id: 'vague-chat',
    label: 'Sample 1 · Vague Chat',
    shortLabel: 'Sample 1: Vague Chat',
    description: 'Bakery website DM packed with subjective terms',
    text: 'Hey! Can you build a modern website for my bakery quickly? Needs to look clean and work on phones. Let me know!',
  },
  {
    id: 'partial-email',
    label: 'Sample 2 · Partial Scope Email',
    shortLabel: 'Sample 2: Partial Scope Email',
    description: 'Architecture portfolio with partial constraints & mixed clarity',
    text: 'Hi team, we need a 5-page portfolio site for our architecture studio by March 15th. We already have all project photos ready, but we need you to write the copy. Budget is around $1,200. Needs a contact form and fast loading.',
  },
  {
    id: 'ambiguous-dm',
    label: 'Sample 3 · Ambiguous App DM',
    shortLabel: 'Sample 3: Ambiguous App DM',
    description: 'Pet-walker marketplace MVP with deferred payments & platforms',
    text: "Want an MVP app like Uber for local pet walkers ASAP. Keep it simple for now, iOS and Android if possible. We'll figure out payment details later.",
  },
];

export const AUDIT_CATEGORIES = [
  {
    id: 'deliverables',
    label: 'Deliverables & Pages',
    description: 'Exact screens, pages, platforms, and artifacts to ship',
    priority: 1,
  },
  {
    id: 'features',
    label: 'Core Features',
    description: 'Functional flows, integrations, and interactive behaviors',
    priority: 1,
  },
  {
    id: 'timeline',
    label: 'Timeline & Deadline',
    description: 'Hard launch dates, milestones, and review turnaround',
    priority: 2,
  },
  {
    id: 'content',
    label: 'Content & Asset Ownership',
    description: 'Who supplies copy, photography, branding, and accounts',
    priority: 3,
  },
  {
    id: 'budget',
    label: 'Budget & Constraints',
    description: 'Approved spend cap, currency, and payment schedule',
    priority: 4,
  },
  {
    id: 'definition_of_done',
    label: 'Definition of Done / Tech Stack',
    description: 'Acceptance criteria, performance targets, hosting, and QA',
    priority: 5,
  },
];

export const VAGUE_TERMS_DICTIONARY = [
  {
    pattern: /\bmodern\b/gi,
    term: 'modern',
    trap: 'Subjective aesthetic — could mean editorial minimalism, 3D WebGL, or brutalism, wildly altering design hours.',
    clarification: 'Ask for 2–3 reference sites they admire and specific brand guidelines.',
  },
  {
    pattern: /\bclean\b/gi,
    term: 'clean',
    trap: 'Visual buzzword — clients often use "clean" to hide unstated layout, typography, or animation expectations.',
    clarification: 'Confirm layout references and whether custom illustrations or stock assets are expected.',
  },
  {
    pattern: /\bquickly\b/gi,
    term: 'quickly',
    trap: 'Unbounded urgency — "quickly" might mean 48 hours to the client and 3 weeks to the builder.',
    clarification: 'Lock down an exact calendar target date and milestone review cadence.',
  },
  {
    pattern: /\bASAP\b/gi,
    term: 'ASAP',
    trap: 'Emergency expectation without a date — creates immediate burnout and rush-fee disputes.',
    clarification: 'Ask for the real business event driving urgency and the earliest acceptable launch date.',
  },
  {
    pattern: /\bsimple\b/gi,
    term: 'simple',
    trap: 'Hidden complexity — "simple" to a non-technical stakeholder often still implies auth, admin dashboards, and notifications.',
    clarification: 'List explicit must-have vs. out-of-scope features before quoting.',
  },
  {
    pattern: /\bfor now\b/gi,
    term: 'for now',
    trap: 'Deferred scope creep — implies a Phase 2 expectation that may require foundational architecture decisions today.',
    clarification: 'Separate Phase 1 launch requirements from Phase 2 backlog items in writing.',
  },
  {
    pattern: /\baround\b/gi,
    term: 'around',
    trap: 'Soft budget anchor — leaves ambiguity over whether the number is a hard ceiling, a midpoint, or excludes third-party fees.',
    clarification: 'Confirm the exact approved budget ceiling and currency.',
  },
  {
    pattern: /\bif possible\b/gi,
    term: 'if possible',
    trap: 'Conditional deliverable — turns a major cost multiplier (e.g., dual-platform mobile) into a gray-area expectation.',
    clarification: 'Decide upfront whether both platforms are in Phase 1 or if one is deferred.',
  },
  {
    pattern: /\blike Uber\b/gi,
    term: 'like Uber',
    trap: 'Analogy trap — Uber involves two-sided dispatch, live GPS, surge pricing, escrow payouts, and ratings; copying "Uber" can 10x effort.',
    clarification: 'Pin down the 2–3 core workflows actually needed for the initial MVP.',
  },
  {
    pattern: /\bfast loading\b/gi,
    term: 'fast loading',
    trap: 'Unmeasured performance claim — lacks a concrete benchmark for acceptance testing.',
    clarification: 'Agree on an objective target such as Lighthouse Performance >= 90 or LCP < 2.5s.',
  },
  {
    pattern: /\bwork on phones\b/gi,
    term: 'work on phones',
    trap: 'Ambiguous mobile scope — could mean basic responsive CSS or a touch-optimized mobile web app with native gestures.',
    clarification: 'Confirm responsive mobile browser support vs. dedicated native mobile views.',
  },
  {
    pattern: /\blater\b/gi,
    term: 'later',
    trap: 'Deferred dependency — postponing payment or core logic often blocks data modeling and checkout/payout architecture.',
    clarification: 'Clarify whether payments happen offline in Phase 1 or need Stripe/payment scaffolding now.',
  },
  {
    pattern: /\bsoon\b/gi,
    term: 'soon',
    trap: 'Vague timeline — lacks a concrete delivery date or dependency owner.',
    clarification: 'Request a specific launch date and confirm when client assets will arrive.',
  },
  {
    pattern: /\buser[- ]friendly\b/gi,
    term: 'user-friendly',
    trap: 'Non-testable requirement — cannot be signed off objectively at handoff.',
    clarification: 'Define concrete UX/accessibility standards (e.g., WCAG AA, 3-step checkout).',
  },
  {
    pattern: /\bbasic\b/gi,
    term: 'basic',
    trap: 'Understated scope — "basic" e-commerce or auth still carries edge cases, error states, and security requirements.',
    clarification: 'Enumerate exact screens and states included in the "basic" tier.',
  },
  {
    pattern: /\bflexible\b/gi,
    term: 'flexible',
    trap: 'Open-ended constraint — often masks either an unapproved budget or shifting launch targets.',
    clarification: 'Establish a concrete baseline range and revision limit.',
  },
  {
    pattern: /\b(?:budget\s+)?(?:isn't|is\s+not)\s+fixed\b/gi,
    term: "isn't fixed",
    trap: 'Unbounded budget — without a spending ceiling, technical recommendations and design depth cannot be calibrated.',
    clarification: 'Establish a target budget bracket or Phase 1 cap before scoping.',
  },
  {
    pattern: /\betc\.?\b/gi,
    term: 'etc.',
    trap: 'Unbounded list — leaves an open door for arbitrary extra features during review.',
    clarification: 'Replace "etc." with a closed, numbered list of included deliverables.',
  },
];

export const BRIEF_FIELD_DEFINITIONS = [
  { key: 'projectGoal', label: 'Project Goal', category: 'deliverables' },
  { key: 'targetPages', label: 'Target Pages / Screens', category: 'deliverables' },
  { key: 'confirmedFeatures', label: 'Confirmed Features', category: 'features' },
  { key: 'timeline', label: 'Timeline / Deadline', category: 'timeline' },
  { key: 'contentProvider', label: 'Content Provider', category: 'content' },
  { key: 'budget', label: 'Budget / Constraints', category: 'budget' },
  { key: 'definitionOfDone', label: 'Definition of Done', category: 'definition_of_done' },
];

