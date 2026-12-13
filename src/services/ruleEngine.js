import { AUDIT_CATEGORIES } from '../data/presets.js';
import { TBC_VALUE, detectVagueWording } from '../utils/verifier.js';

function matchFirst(text, regexes) {
  for (const regex of regexes) {
    const m = text.match(regex);
    if (m && m[0]) {
      return m[0].trim();
    }
  }
  return null;
}

function matchAllUnique(text, regexes) {
  const candidates = [];
  for (const regex of regexes) {
    const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
    const globalRegex = new RegExp(regex.source, flags);
    let m;
    while ((m = globalRegex.exec(text)) !== null) {
      const hit = m[0].trim();
      if (hit) {
        candidates.push({ hit, start: m.index, end: m.index + hit.length });
      }
    }
  }

  candidates.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);

  const accepted = [];
  const seenLower = new Set();

  for (const cand of candidates) {
    const key = cand.hit.toLowerCase();
    if (seenLower.has(key)) continue;
    const overlapsExisting = accepted.some(
      (prev) => cand.start >= prev.start && cand.end <= prev.end
    );
    if (!overlapsExisting) {
      seenLower.add(key);
      accepted.push(cand);
    }
  }

  return accepted.sort((a, b) => a.start - b.start).map((c) => c.hit);
}

function isGibberishOrMinimal(rawText) {
  const trimmed = rawText.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length <= 2) return true;

  const alphaWords = words.filter((w) => /[a-zA-Z]{2,}/.test(w));
  if (alphaWords.length < 3) return true;

  const projectSignals =
    /\b(build|create|make|need|want|website|site|app|platform|page|pages|landing|portfolio|store|shop|dashboard|tool|mvp|software|design|develop|redesign|portal|booking|clinic|bakery|studio|api|budget|deadline|launch|feature|form|mobile|ios|android|logo|copy|photos|reminders|slots)\b/i;
  return !projectSignals.test(trimmed) && words.length < 8;
}

export function runDeterministicAnalysis(rawText) {
  const text = (rawText || '').trim();
  const auditItems = [];
  const checklist = [];
  const vagueTerms = detectVagueWording(text);

  if (!text || isGibberishOrMinimal(text)) {
    const minimalAudit = AUDIT_CATEGORIES.map((cat) => ({
      id: `audit-${cat.id}-missing`,
      category: cat.id,
      label: cat.label,
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'Input does not contain enough concrete project information to confirm this dimension.',
    }));

    return {
      auditItems: minimalAudit,
      briefFields: {
        projectGoal: TBC_VALUE,
        targetPages: TBC_VALUE,
        confirmedFeatures: TBC_VALUE,
        timeline: TBC_VALUE,
        contentProvider: TBC_VALUE,
        budget: TBC_VALUE,
        definitionOfDone: TBC_VALUE,
      },
      checklist: [
        { id: 'chk-1', text: '[TBC] Confirm primary deliverable & project goal', confirmed: false, checked: false, exactQuote: null },
        { id: 'chk-2', text: '[TBC] Define required pages / screens & core features', confirmed: false, checked: false, exactQuote: null },
        { id: 'chk-3', text: '[TBC] Confirm target launch date & milestones', confirmed: false, checked: false, exactQuote: null },
        { id: 'chk-4', text: '[TBC] Confirm copy, images, and brand asset ownership', confirmed: false, checked: false, exactQuote: null },
        { id: 'chk-5', text: '[TBC] Confirm approved budget & acceptance criteria', confirmed: false, checked: false, exactQuote: null },
      ],
      questions: [
        {
          id: 'q-1',
          priority: 1,
          categoryLabel: 'Core Scope / Pages',
          question: 'What are you looking to build (e.g., marketing website, web app, mobile app), and which specific pages or screens do you need in Phase 1?',
        },
        {
          id: 'q-2',
          priority: 1,
          categoryLabel: 'Core Features',
          question: 'What are the 2–3 must-have user actions or features required at launch?',
        },
        {
          id: 'q-3',
          priority: 2,
          categoryLabel: 'Timeline / Deadline',
          question: 'Do you have a target launch date or upcoming event driving the schedule?',
        },
        {
          id: 'q-4',
          priority: 3,
          categoryLabel: 'Content Ownership',
          question: 'Will you provide the written copy, photos, and branding assets, or should content creation be included in scope?',
        },
        {
          id: 'q-5',
          priority: 4,
          categoryLabel: 'Budget / Constraints',
          question: 'What budget range has been approved for this project?',
        },
      ],
      engineUsed: 'deterministic',
    };
  }

  // =========================================================================
  // 1. DELIVERABLES & PAGES
  // =========================================================================
  const pageCountQuote = matchFirst(text, [
    /\b\d+\s*[- ]?\s*(?:page|pages|screen|screens|view|views)\s+(?:portfolio\s+|marketing\s+|company\s+|landing\s+|business\s+|web\s*)?(?:site|website|app|platform)?/i,
    /\b\d+\s*[- ]?\s*(?:page|pages|screen|screens|view|views)\b/i,
  ]);

  const namedPages = matchAllUnique(text, [
    /\b(?:home\s*page|about\s*(?:us\s*)?page|contact\s*page|pricing\s*page|landing\s*page|portfolio\s*site|blog|dashboard|admin\s*panel|checkout\s*page)\b/i,
  ]);

  const concreteDeliverableHits = matchAllUnique(text, [
    /\b(?:web\s+app|mobile\s+app|booking\s+app|booking\s+system|customer\s+portal|client\s+portal|patient\s+portal|portal|dashboard|landing\s+page|e-?commerce\s+store|online\s+store|API|MVP\s+app|MVP)\b/i,
  ]);

  const domainQuote = matchFirst(text, [
    /\b(?:website|portfolio\s+site|landing\s+page|booking\s+app|booking\s+system|web\s+app|mobile\s+app|portal|dashboard|e-?commerce\s+store)\s+for\s+(?:my|our|a|the)(?:\s+(?!quickly\b|ASAP\b|soon\b|by\b|on\b|with\b|in\b)[a-z0-9-]+){1,4}/i,
    /\blocal(?:\s+(?!quickly\b|ASAP\b|soon\b|by\b|on\b|with\b)[a-z0-9-]+){1,3}/i,
  ]);

  const vagueDeliverableQuote = matchFirst(text, [
    /\bmodern\s+website\b/i,
    /\bMVP\s+app\s+like\s+[A-Za-z0-9]+\b/i,
    /\bsimple\s+(?:website|site|app|landing\s+page|booking\s+app)\b/i,
    /\bbasic\s+(?:website|site|app|store)\b/i,
  ]);

  const conditionalPlatformQuote = matchFirst(text, [
    /\biOS\s+and\s+Android\s+if\s+possible\b/i,
    /\biOS\s+(?:&|and)\s+Android\s+(?:maybe|eventually|if\s+budget)\b/i,
  ]);

  const confirmedPlatformQuote = !conditionalPlatformQuote
    ? matchFirst(text, [
        /\biOS\s+and\s+Android\b/i,
        /\b(?:iOS|Android)\s+app\b/i,
      ])
    : null;

  let confirmedGoalValue = TBC_VALUE;
  let confirmedGoalQuote = null;
  let confirmedPagesValue = TBC_VALUE;

  if (pageCountQuote) {
    const cleanDomain = domainQuote
      ? domainQuote.replace(/^(?:website|portfolio\s+site|landing\s+page)\s+for\s+(?:our|my|a|the)\s+/i, '')
      : '';
    confirmedPagesValue = cleanDomain ? `${pageCountQuote} (${cleanDomain})` : pageCountQuote;
    confirmedGoalValue = cleanDomain ? `${pageCountQuote} (${cleanDomain})` : pageCountQuote;
    confirmedGoalQuote = pageCountQuote;

    auditItems.push({
      id: 'audit-deliv-count',
      category: 'deliverables',
      label: 'Deliverable & Page Count',
      status: 'Confirmed',
      value: pageCountQuote,
      exactQuote: pageCountQuote,
      rationale: 'Explicit deliverable format and page/screen count stated in the request.',
    });
    checklist.push({
      id: 'chk-deliv-1',
      text: `Build ${pageCountQuote}`,
      confirmed: true,
      checked: false,
      exactQuote: pageCountQuote,
    });

    if (namedPages.length < 2) {
      auditItems.push({
        id: 'audit-deliv-sitemap-missing',
        category: 'deliverables',
        label: 'Exact Page / Screen Breakdown (Sitemap)',
        status: 'Missing',
        value: TBC_VALUE,
        exactQuote: null,
        rationale: `Page count ("${pageCountQuote}") is specified, but the individual page names, hierarchy, and sections are omitted.`,
      });
      checklist.push({
        id: 'chk-deliv-pages-tbc',
        text: '[TBC] Confirm exact list and structure of all pages/screens (Sitemap)',
        confirmed: false,
        checked: false,
        exactQuote: null,
      });
    }
  } else if (namedPages.length > 0) {
    confirmedPagesValue = namedPages.join(', ');
    confirmedGoalValue = domainQuote || namedPages.join(', ');
    confirmedGoalQuote = domainQuote || namedPages[0];

    auditItems.push({
      id: 'audit-deliv-named',
      category: 'deliverables',
      label: 'Named Pages / Deliverables',
      status: 'Confirmed',
      value: namedPages.join(', '),
      exactQuote: namedPages[0],
      rationale: 'Specific deliverable or page names identified in the request.',
    });
    namedPages.forEach((p, idx) => {
      checklist.push({
        id: `chk-deliv-named-${idx}`,
        text: `Design & build ${p}`,
        confirmed: true,
        checked: false,
        exactQuote: p,
      });
    });
  } else if (concreteDeliverableHits.length > 0 && !vagueDeliverableQuote) {
    const primaryDeliv = concreteDeliverableHits[0];
    confirmedGoalValue = domainQuote
      ? domainQuote.charAt(0).toUpperCase() + domainQuote.slice(1)
      : primaryDeliv;
    confirmedGoalQuote = domainQuote || primaryDeliv;

    auditItems.push({
      id: 'audit-deliv-artifact',
      category: 'deliverables',
      label: 'Primary Deliverable Type',
      status: 'Confirmed',
      value: concreteDeliverableHits.join(', '),
      exactQuote: primaryDeliv,
      rationale: 'Concrete software deliverable named, though exact screen/page inventory is not yet defined.',
    });
    checklist.push({
      id: 'chk-deliv-artifact',
      text: `Build ${primaryDeliv}`,
      confirmed: true,
      checked: false,
      exactQuote: primaryDeliv,
    });
    auditItems.push({
      id: 'audit-deliv-sitemap-missing',
      category: 'deliverables',
      label: 'Exact Page / Screen Breakdown (Sitemap)',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'Primary deliverable type is stated, but individual screens, user views, and navigation structure are not listed.',
    });
    checklist.push({
      id: 'chk-deliv-pages-tbc',
      text: '[TBC] Define exact screen inventory & navigation sitemap',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  if (vagueDeliverableQuote) {
    auditItems.push({
      id: 'audit-deliv-vague',
      category: 'deliverables',
      label: 'Deliverable Scope & Sitemap',
      status: 'Unclear',
      value: TBC_VALUE,
      exactQuote: vagueDeliverableQuote,
      rationale: 'Uses subjective or analogy-based framing without specifying page count, user roles, or concrete screen inventory.',
    });
  }

  if (conditionalPlatformQuote) {
    auditItems.push({
      id: 'audit-deliv-platform-unclear',
      category: 'deliverables',
      label: 'Target Platforms (iOS / Android)',
      status: 'Unclear',
      value: TBC_VALUE,
      exactQuote: conditionalPlatformQuote,
      rationale: '"if possible" leaves dual-platform native/cross-platform delivery undecided, which materially impacts effort and store submission scope.',
    });
    checklist.push({
      id: 'chk-deliv-platform-tbc',
      text: '[TBC] Confirm mobile platform scope (iOS only, Android only, or cross-platform)',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  } else if (confirmedPlatformQuote) {
    if (confirmedPagesValue === TBC_VALUE) {
      confirmedPagesValue = confirmedPlatformQuote;
    }
    auditItems.push({
      id: 'audit-deliv-platform-confirmed',
      category: 'deliverables',
      label: 'Target Platform',
      status: 'Confirmed',
      value: confirmedPlatformQuote,
      exactQuote: confirmedPlatformQuote,
      rationale: 'Explicit target platform specified in the client request.',
    });
  }

  if (domainQuote && !confirmedGoalQuote) {
    confirmedGoalValue = domainQuote.charAt(0).toUpperCase() + domainQuote.slice(1);
    confirmedGoalQuote = domainQuote;
    auditItems.push({
      id: 'audit-deliv-domain',
      category: 'deliverables',
      label: 'Project Domain & Audience',
      status: 'Confirmed',
      value: confirmedGoalValue,
      exactQuote: domainQuote,
      rationale: 'Target business/audience domain explicitly stated in the request.',
    });
  } else if (!confirmedGoalQuote) {
    const mvpQuote = matchFirst(text, [/\bMVP\s+app\b/i, /\bwebsite\b/i, /\bweb\s+app\b/i, /\bmobile\s+app\b/i]);
    if (mvpQuote) {
      confirmedGoalValue = mvpQuote;
      confirmedGoalQuote = mvpQuote;
      auditItems.push({
        id: 'audit-deliv-type',
        category: 'deliverables',
        label: 'Project Format',
        status: 'Confirmed',
        value: mvpQuote,
        exactQuote: mvpQuote,
        rationale: 'General product format mentioned, though exact screens remain unconfirmed.',
      });
    }
  }

  if (!auditItems.some((i) => i.category === 'deliverables')) {
    auditItems.push({
      id: 'audit-deliv-missing',
      category: 'deliverables',
      label: 'Exact Pages / Screens',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'No explicit sitemap, page count, or screen list was provided.',
    });
  }

  if (!pageCountQuote && namedPages.length === 0 && !checklist.some((c) => c.id.startsWith('chk-deliv'))) {
    checklist.push({
      id: 'chk-deliv-tbc',
      text: '[TBC] Define exact page/screen inventory & sitemap',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  // =========================================================================
  // 2. CORE FEATURES
  // =========================================================================
  const concreteFeatures = matchAllUnique(text, [
    /\bcontact\s+form\b/i,
    /\b(?:inquiry|lead)\s+form\b/i,
    /\bbooking\s+(?:form|system|flow|calendar)\b/i,
    /\b(?:pick|choose|select|book)\s+(?:time\s+)?slots\b/i,
    /\b(?:slot\s+booking|appointment\s+scheduling|scheduling)\b/i,
    /\b(?:get|send|automated)\s+reminders\b/i,
    /\b(?:SMS|email|push)\s+(?:notifications?|reminders?|alerts?)\b/i,
    /\b(?:notifications?|reminders?)\b/i,
    /\bonline\s+(?:ordering|booking|payments?|store)\b/i,
    /\b(?:user\s+)?(?:login|authentication|auth|sign[- ]?up|accounts?)\b/i,
    /\badmin\s+(?:panel|dashboard)\b/i,
    /\bsearch(?:\s+bar|\s+and\s+filter(?:ing)?|\s*\/\s*filtering)?\b/i,
    /\bfiltering\b/i,
    /\bnewsletter(?:\s+signup)?\b/i,
    /\bGPS\s+tracking\b/i,
    /\bin-app\s+(?:chat|messaging)\b/i,
    /\b(?:live\s+)?chat\b/i,
    /\bmessaging\b/i,
    /\b(?:file|image|document)\s+upload\b/i,
    /\bCMS\b/,
    /\b(?:analytics|reports|reporting)\b/i,
    /\bStripe\b/i,
    /\b(?:online\s+payments?|in-app\s+payments?|payment\s+processing|billing|invoicing)\b/i,
    /\bshopping\s+cart\b/i,
    /\bcheckout\b/i,
  ]);

  const vagueFeatureQuotes = matchAllUnique(text, [
    /\bwork\s+on\s+phones\b/i,
    /\bkeep\s+it\s+simple(?:\s+for\s+now)?\b/i,
    /\bmobile[- ]friendly\b/i,
    /\bbasic\s+features\b/i,
  ]);

  const hasCmsOrEditingMention =
    /\b(cms|wordpress|webflow|sanity|strapi|contentful|admin\s+panel|self[- ]manage|edit\s+.*ourselves|manage\s+content)\b/i.test(
      text
    );

  // =========================================================================
  // 3. TIMELINE & DEADLINE
  // =========================================================================
  const explicitDateQuote = matchFirst(text, [
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?\b/i,
    /\b\d{4}-\d{2}-\d{2}\b/,
    /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/,
    /\bQ[1-4]\s+\d{4}\b/i,
  ]);

  const relativeDateQuote = !explicitDateQuote
    ? matchFirst(text, [
        /\b(?:by\s+)?(?:next|this)\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|week|month)\b/i,
        /\b(?:by\s+)?end\s+of\s+(?:this\s+|the\s+)?(?:week|month|quarter|year)\b/i,
        /\b(?:within|in)\s+\d+\s+(?:days?|weeks?|months?)\b/i,
      ])
    : null;

  const vagueTimelineQuote = matchFirst(text, [
    /\bASAP\b/i,
    /\bas\s+soon\s+as\s+possible\b/i,
    /\bquickly\b/i,
    /\bsoon\b/i,
    /\burgently?\b/i,
    /\bright\s+away\b/i,
  ]);

  const hasRevisionMention =
    /\b(revisions?|review\s+rounds?|milestones?|feedback\s+turnaround|check[- ]?ins?|approvals?)\b/i.test(
      text
    );

  // =========================================================================
  // 4. CONTENT & ASSET OWNERSHIP
  // =========================================================================
  const clientAssetsQuote = matchFirst(text, [
    /\b(?:we|I)\s+(?:already\s+)?have\s+(?:all\s+)?(?:the\s+)?(?:project\s+)?(?:photos|images|pictures|branding|logo|copy|content|assets)(?:\s+ready)?\b/i,
    /\b(?:all\s+)?(?:project\s+)?(?:photos|images|logo|copy|content)\s+(?:are|is)\s+ready\b/i,
  ]);

  const vendorCopyQuote = matchFirst(text, [
    /\bneed\s+(?:you|your\s+team)\s+to\s+write\s+(?:the\s+)?(?:copy|content|text)\b/i,
    /\bwrite\s+(?:the\s+)?(?:copy|content|text)\s+for\s+us\b/i,
  ]);

  const pendingAssetsQuote = matchFirst(text, [
    /\b(?:we'll|we\s+will|i'll|i\s+will|they'll)\s+(?:share|send|provide|upload)\s+(?:the\s+)?(?:logo|photos|images|copy|content|branding|assets)\s+later\b/i,
    /\b(?:logo|branding|copy|photos|images|content|assets)\s+(?:are|is)\s+(?:not\s+ready|pending|coming\s+later)\b/i,
    /\bbranding\s+not\s+ready\b/i,
  ]);

  const hasBrandingMention =
    /\b(logo|brand(?:ing)?|brand\s+guidelines|style\s+guide|fonts?|color\s+palette)\b/i.test(text);

  // Populate Core Features (including paid agency copywriting when requested)
  let confirmedFeaturesValue = TBC_VALUE;
  const featureDeliverables = [...concreteFeatures];
  if (vendorCopyQuote) {
    featureDeliverables.push('Copywriting (agency-written)');
  }

  if (featureDeliverables.length > 0) {
    confirmedFeaturesValue = featureDeliverables.join(', ');
  }

  if (concreteFeatures.length > 0) {
    concreteFeatures.forEach((feat, idx) => {
      auditItems.push({
        id: `audit-feat-conf-${idx}`,
        category: 'features',
        label: `Feature: ${feat}`,
        status: 'Confirmed',
        value: feat,
        exactQuote: feat,
        rationale: 'Explicitly requested functional feature.',
      });
      checklist.push({
        id: `chk-feat-conf-${idx}`,
        text: `Implement ${feat}`,
        confirmed: true,
        checked: false,
        exactQuote: feat,
      });
    });
  }

  vagueFeatureQuotes.forEach((vFeat, idx) => {
    auditItems.push({
      id: `audit-feat-vague-${idx}`,
      category: 'features',
      label: 'Ambiguous Feature Scope',
      status: 'Unclear',
      value: TBC_VALUE,
      exactQuote: vFeat,
      rationale: 'Describes behavior or scope boundaries subjectively without naming exact functional requirements.',
    });
  });

  if (concreteFeatures.length === 0) {
    auditItems.push({
      id: 'audit-feat-missing',
      category: 'features',
      label: 'Must-Have Functional Features',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'No concrete interactive features (forms, auth, booking, search, integrations) were specified.',
    });
    checklist.push({
      id: 'chk-feat-tbc',
      text: '[TBC] Finalize must-have feature list & user flows',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  } else if (!hasCmsOrEditingMention) {
    auditItems.push({
      id: 'audit-feat-cms-missing',
      category: 'features',
      label: 'CMS / Post-Launch Editing Needs',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'Unclear whether the client needs a CMS or admin interface to update content/records post-launch.',
    });
    checklist.push({
      id: 'chk-feat-cms-tbc',
      text: '[TBC] Confirm CMS / post-launch content editing requirements',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  // Populate Timeline Audit & Checklist
  let confirmedTimelineValue = TBC_VALUE;
  if (explicitDateQuote) {
    confirmedTimelineValue = `By ${explicitDateQuote}`;
    auditItems.push({
      id: 'audit-time-conf',
      category: 'timeline',
      label: 'Target Launch Date',
      status: 'Confirmed',
      value: confirmedTimelineValue,
      exactQuote: explicitDateQuote,
      rationale: 'Concrete calendar deadline stated in the client request.',
    });
    checklist.push({
      id: 'chk-time-conf',
      text: `Meet target deadline: ${explicitDateQuote}`,
      confirmed: true,
      checked: false,
      exactQuote: explicitDateQuote,
    });
  } else if (relativeDateQuote) {
    confirmedTimelineValue = relativeDateQuote;
    auditItems.push({
      id: 'audit-time-rel',
      category: 'timeline',
      label: 'Target Deadline Window',
      status: 'Confirmed',
      value: relativeDateQuote,
      exactQuote: relativeDateQuote,
      rationale: 'Explicit relative timeframe stated; confirm exact calendar date and review buffer.',
    });
    checklist.push({
      id: 'chk-time-rel',
      text: `Target delivery: ${relativeDateQuote}`,
      confirmed: true,
      checked: false,
      exactQuote: relativeDateQuote,
    });
  } else if (vagueTimelineQuote) {
    auditItems.push({
      id: 'audit-time-vague',
      category: 'timeline',
      label: 'Target Launch Date',
      status: 'Unclear',
      value: TBC_VALUE,
      exactQuote: vagueTimelineQuote,
      rationale: `"${vagueTimelineQuote}" communicates urgency without a specific calendar date or review milestones.`,
    });
    checklist.push({
      id: 'chk-time-tbc',
      text: '[TBC] Lock in target launch date and milestone check-ins',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  } else {
    auditItems.push({
      id: 'audit-time-missing',
      category: 'timeline',
      label: 'Target Launch Date',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'No deadline, target launch window, or schedule constraints mentioned.',
    });
    checklist.push({
      id: 'chk-time-tbc',
      text: '[TBC] Lock in target launch date and milestone check-ins',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  if ((explicitDateQuote || relativeDateQuote) && !hasRevisionMention) {
    auditItems.push({
      id: 'audit-time-revisions-missing',
      category: 'timeline',
      label: 'Review & Revision Rounds',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'No milestone check-ins, client feedback turnaround SLA, or revision round cap specified.',
    });
    checklist.push({
      id: 'chk-time-revisions-tbc',
      text: '[TBC] Agree on client review turnaround & included revision rounds',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  // Populate Content Audit & Checklist
  let confirmedContentValue = TBC_VALUE;
  const contentParts = [];

  if (clientAssetsQuote) {
    contentParts.push(`Client supplies assets (${clientAssetsQuote})`);
    auditItems.push({
      id: 'audit-content-client',
      category: 'content',
      label: 'Client-Provided Assets',
      status: 'Confirmed',
      value: clientAssetsQuote,
      exactQuote: clientAssetsQuote,
      rationale: 'Client confirmed existing visual assets are prepared.',
    });
    checklist.push({
      id: 'chk-content-client',
      text: `Collect client assets (${clientAssetsQuote})`,
      confirmed: true,
      checked: false,
      exactQuote: clientAssetsQuote,
    });
  }

  if (vendorCopyQuote) {
    contentParts.push(`Builder/team writes copy (${vendorCopyQuote})`);
    auditItems.push({
      id: 'audit-content-vendor',
      category: 'content',
      label: 'Copywriting Responsibility',
      status: 'Confirmed',
      value: 'Agency / developer writes copy',
      exactQuote: vendorCopyQuote,
      rationale: 'Client explicitly requested copywriting to be handled by the builder.',
    });
    checklist.push({
      id: 'chk-content-vendor',
      text: 'Draft and approve website copy',
      confirmed: true,
      checked: false,
      exactQuote: vendorCopyQuote,
    });
  }

  if (pendingAssetsQuote) {
    auditItems.push({
      id: 'audit-content-pending',
      category: 'content',
      label: 'Pending Brand / Asset Delivery',
      status: 'Unclear',
      value: TBC_VALUE,
      exactQuote: pendingAssetsQuote,
      rationale: 'Assets are deferred ("later" / "not ready"), creating a critical-path dependency without a handoff date.',
    });
    checklist.push({
      id: 'chk-content-pending-tbc',
      text: `[TBC] Confirm delivery date for pending assets (${pendingAssetsQuote})`,
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  if (contentParts.length > 0) {
    confirmedContentValue = contentParts.join('; ');
    if (!hasBrandingMention) {
      auditItems.push({
        id: 'audit-content-brand-missing',
        category: 'content',
        label: 'Brand Guidelines, Logo & Styling Assets',
        status: 'Missing',
        value: TBC_VALUE,
        exactQuote: null,
        rationale: 'Photos/copy ownership was mentioned, but logo files, color palette, and typography guidelines were not specified.',
      });
      checklist.push({
        id: 'chk-content-brand-tbc',
        text: '[TBC] Confirm logo, brand guidelines & typography assets',
        confirmed: false,
        checked: false,
        exactQuote: null,
      });
    }
  } else {
    auditItems.push({
      id: 'audit-content-missing',
      category: 'content',
      label: 'Copy, Photos & Brand Assets',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'Unclear who owns copywriting, photography, brand assets, and production copy approvals.',
    });
    checklist.push({
      id: 'chk-content-tbc',
      text: '[TBC] Confirm ownership for copy, photos, logo & brand guidelines',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  // =========================================================================
  // 5. BUDGET & CONSTRAINTS
  // =========================================================================
  const hedgedBudgetQuote = matchFirst(text, [
    /\b(?:budget\s+is\s+)?(?:around|approx(?:imately)?|roughly|about|maybe)\s+[$€£]\s*\d[\d,]*(?:\.\d{2})?k?\b/i,
    /\b(?:around|approx(?:imately)?|roughly|about)\s+\d[\d,]*\s*(?:USD|EUR|GBP|dollars)\b/i,
    /\bbudget\s+(?:isn't|is\s+not)\s+fixed\b/i,
    /\bbudget\s+(?:is\s+)?flexible\b/i,
    /\bno\s+fixed\s+budget\b/i,
  ]);

  const deferredPaymentQuote = matchFirst(text, [
    /\bfigure\s+out\s+payment\s+(?:details\s+)?later\b/i,
    /\bpayment\s+details\s+later\b/i,
    /\bdiscuss\s+(?:budget|pricing|payment)\s+later\b/i,
  ]);

  const firmBudgetQuote =
    !hedgedBudgetQuote
      ? matchFirst(text, [
          /[$€£]\s*\d[\d,]*(?:\.\d{2})?k?\b/i,
          /\b\d[\d,]*\s*(?:USD|EUR|GBP|dollars)\b/i,
        ])
      : null;

  const hasPaymentTermsMention =
    /\b(milestones?|deposit|upfront|50%|installments?|third[- ]party\s+fees?|subscription\s+costs?)\b/i.test(
      text
    );

  let confirmedBudgetValue = TBC_VALUE;
  if (firmBudgetQuote) {
    confirmedBudgetValue = firmBudgetQuote;
    auditItems.push({
      id: 'audit-budget-conf',
      category: 'budget',
      label: 'Approved Budget',
      status: 'Confirmed',
      value: firmBudgetQuote,
      exactQuote: firmBudgetQuote,
      rationale: 'Concrete numeric budget figure provided without hedging qualifiers.',
    });
    checklist.push({
      id: 'chk-budget-conf',
      text: `Scope solution within ${firmBudgetQuote} budget`,
      confirmed: true,
      checked: false,
      exactQuote: firmBudgetQuote,
    });
  } else if (hedgedBudgetQuote) {
    auditItems.push({
      id: 'audit-budget-hedged',
      category: 'budget',
      label: 'Estimated / Flexible Budget',
      status: 'Unclear',
      value: TBC_VALUE,
      exactQuote: hedgedBudgetQuote,
      rationale: 'Budget is hedged or non-fixed — unclear whether there is a hard ceiling or whether third-party fees/copywriting are included.',
    });
    checklist.push({
      id: 'chk-budget-tbc',
      text: '[TBC] Confirm hard budget ceiling & payment milestones',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  } else if (deferredPaymentQuote) {
    auditItems.push({
      id: 'audit-budget-deferred',
      category: 'budget',
      label: 'Budget & Payment Architecture',
      status: 'Unclear',
      value: TBC_VALUE,
      exactQuote: deferredPaymentQuote,
      rationale: 'Deferring payment details obscures both the project budget and whether in-app payment processing (e.g., Stripe Connect) is needed.',
    });
    checklist.push({
      id: 'chk-budget-tbc',
      text: '[TBC] Confirm project budget & Phase 1 payment handling',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  } else {
    auditItems.push({
      id: 'audit-budget-missing',
      category: 'budget',
      label: 'Budget & Commercial Constraints',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'No budget range, ceiling, or commercial constraint stated.',
    });
    checklist.push({
      id: 'chk-budget-tbc',
      text: '[TBC] Confirm approved budget range & payment terms',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  if ((firmBudgetQuote || hedgedBudgetQuote) && !hasPaymentTermsMention) {
    auditItems.push({
      id: 'audit-budget-terms-missing',
      category: 'budget',
      label: 'Payment Milestones & Third-Party Fees',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'Payment schedule (deposit vs. final) and responsibility for third-party costs (hosting, domain, SaaS fees) are omitted.',
    });
  }

  // =========================================================================
  // 6. DEFINITION OF DONE / TECH STACK
  // =========================================================================
  const techStackHits = matchAllUnique(text, [
    /\b(?:React|Next\.js|Vue|Angular|WordPress|Webflow|Shopify|Squarespace|Wix|Tailwind|Node\.js|Python|Django|PostgreSQL|Firebase|Supabase|Vercel|Netlify|React Native|Flutter|Swift|Kotlin|Lighthouse\s*>?\s*\d+)\b/i,
  ]);

  const vagueDodQuote = matchFirst(text, [
    /\bfast\s+loading\b/i,
    /\blook\s+clean\b/i,
    /\blooks?\s+great\b/i,
    /\bkeep\s+(?:the\s+)?design\s+simple\b/i,
    /\buser[- ]friendly\b/i,
    /\bscalable\b/i,
  ]);

  const hasHostingOrDeploymentMention =
    /\b(hosting|domain|dns|vercel|netlify|aws|cloudflare|app\s+store|play\s+store|deploy(?:ment)?|server)\b/i.test(
      text
    );

  let confirmedDodValue = TBC_VALUE;
  if (techStackHits.length > 0) {
    confirmedDodValue = techStackHits.join(', ');
    auditItems.push({
      id: 'audit-dod-tech',
      category: 'definition_of_done',
      label: 'Tech Stack / Measurable Target',
      status: 'Confirmed',
      value: confirmedDodValue,
      exactQuote: techStackHits[0],
      rationale: 'Explicit technical platform or measurable benchmark named.',
    });
    checklist.push({
      id: 'chk-dod-conf',
      text: `Configure & deploy using ${confirmedDodValue}`,
      confirmed: true,
      checked: false,
      exactQuote: techStackHits[0],
    });
  }

  if (vagueDodQuote) {
    auditItems.push({
      id: 'audit-dod-vague',
      category: 'definition_of_done',
      label: 'Quality & Acceptance Criteria',
      status: 'Unclear',
      value: TBC_VALUE,
      exactQuote: vagueDodQuote,
      rationale: `"${vagueDodQuote}" is subjective and cannot be objectively verified at handoff without measurable criteria.`,
    });
  }

  if (!hasHostingOrDeploymentMention) {
    auditItems.push({
      id: 'audit-dod-hosting-missing',
      category: 'definition_of_done',
      label: 'Hosting, Domain & Deployment Ownership',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'No hosting platform, domain registrar access, app store account, or production deployment ownership was specified.',
    });
  }

  if (techStackHits.length === 0 && !vagueDodQuote) {
    auditItems.push({
      id: 'audit-dod-missing',
      category: 'definition_of_done',
      label: 'Tech Stack & Acceptance Criteria',
      status: 'Missing',
      value: TBC_VALUE,
      exactQuote: null,
      rationale: 'No preferred tech stack, platform constraint, or launch acceptance criteria specified.',
    });
  }

  if (techStackHits.length === 0) {
    checklist.push({
      id: 'chk-dod-tbc',
      text: '[TBC] Agree on tech stack, hosting/domain ownership & launch criteria',
      confirmed: false,
      checked: false,
      exactQuote: null,
    });
  }

  // =========================================================================
  // GENERATE PRIORITIZED CLIENT QUESTIONS (4 to 6 high-impact questions)
  // =========================================================================
  const questions = [];

  const hasUnclearOrMissingDeliv = auditItems.some(
    (i) => i.category === 'deliverables' && (i.status === 'Unclear' || i.status === 'Missing')
  );
  const hasUnclearOrMissingFeat = auditItems.some(
    (i) => i.category === 'features' && (i.status === 'Unclear' || i.status === 'Missing')
  );

  if (pageCountQuote) {
    questions.push({
      id: 'q-scope-pages',
      priority: 1,
      categoryLabel: 'Core Scope / Pages',
      question: `For the ${pageCountQuote}, which exact 5 pages do you need (e.g., Home, Work/Projects, About, Services, Contact), and do you need a CMS to add new projects yourself?`,
    });
  } else if (vagueDeliverableQuote && /like Uber/i.test(vagueDeliverableQuote)) {
    questions.push({
      id: 'q-scope-mvp',
      priority: 1,
      categoryLabel: 'Core Scope / Pages',
      question: `Since you mentioned "${vagueDeliverableQuote}" and "Keep it simple for now", which 2–3 core workflows must be in Phase 1 (e.g., walker profiles, booking request, live GPS tracking, or messaging)?`,
    });
  } else if (concreteFeatures.length > 0 && hasUnclearOrMissingDeliv) {
    questions.push({
      id: 'q-scope-screens',
      priority: 1,
      categoryLabel: 'Core Scope / Pages',
      question: `Beyond the ${concreteFeatures.slice(0, 2).join(' and ')} flows, which exact user screens or admin views do you need (e.g., customer view vs. staff schedule dashboard), and how should reminders be delivered (SMS, email, or push)?`,
    });
  } else if (hasUnclearOrMissingDeliv || hasUnclearOrMissingFeat) {
    questions.push({
      id: 'q-scope-general',
      priority: 1,
      categoryLabel: 'Core Scope / Pages',
      question: `Which specific pages or screens do you need at launch, and what key actions should visitors be able to take (e.g., view menu/catalog, submit an inquiry form, book online)?`,
    });
  }

  if (conditionalPlatformQuote) {
    questions.push({
      id: 'q-scope-platform',
      priority: 1,
      categoryLabel: 'Core Scope / Platforms',
      question: `You mentioned "${conditionalPlatformQuote}" — for the MVP launch, should we prioritize a single platform first (e.g., mobile web or iOS) or do both iOS and Android stores need to launch simultaneously?`,
    });
  } else if (vagueFeatureQuotes.some((v) => /work on phones/i.test(v))) {
    questions.push({
      id: 'q-scope-mobile',
      priority: 1,
      categoryLabel: 'Core Features',
      question: `When you say "work on phones", is a mobile-responsive website sufficient, and are there mobile-specific actions like tap-to-call or map directions you need?`,
    });
  }

  // Priority 2: Timeline / Deadline
  if (vagueTimelineQuote) {
    questions.push({
      id: 'q-timeline-vague',
      priority: 2,
      categoryLabel: 'Timeline / Deadline',
      question: `You noted "${vagueTimelineQuote}" — what exact target launch date are you aiming for, and is there a specific event or promotion tied to it?`,
    });
  } else if (!explicitDateQuote && !relativeDateQuote) {
    questions.push({
      id: 'q-timeline-missing',
      priority: 2,
      categoryLabel: 'Timeline / Deadline',
      question: 'What is your ideal launch date, and how quickly can your team turn around design/copy feedback?',
    });
  } else {
    const targetPhrase = explicitDateQuote || relativeDateQuote;
    const deadlineText = /^(?:by|in|within)\b/i.test(targetPhrase)
      ? targetPhrase
      : `by ${targetPhrase}`;
    questions.push({
      id: 'q-timeline-confirm',
      priority: 2,
      categoryLabel: 'Timeline / Deadline',
      question: `To stay on track ${deadlineText}, what exact calendar milestone schedule and revision turnaround window works for your team?`,
    });
  }

  // Priority 3: Content Ownership
  if (pendingAssetsQuote) {
    questions.push({
      id: 'q-content-pending',
      priority: 3,
      categoryLabel: 'Content Ownership',
      question: `You mentioned "${pendingAssetsQuote}" — when can you share the final logo/brand assets, and who will supply the written copy and service descriptions?`,
    });
  } else if (contentParts.length === 0) {
    questions.push({
      id: 'q-content-missing',
      priority: 3,
      categoryLabel: 'Content Ownership',
      question: 'Who will provide the written copy, photography, and logo/brand guidelines — will you supply them ready to publish, or do you need copywriting and sourcing included?',
    });
  } else if (vendorCopyQuote && clientAssetsQuote) {
    questions.push({
      id: 'q-content-handoff',
      priority: 3,
      categoryLabel: 'Content Ownership',
      question: 'Great that project photos are ready — do you already have logo files/brand guidelines and a rough outline for the copy we will be writing?',
    });
  }

  // Priority 4: Budget / Constraints
  if (hedgedBudgetQuote) {
    questions.push({
      id: 'q-budget-hedged',
      priority: 4,
      categoryLabel: 'Budget / Constraints',
      question: `You mentioned "${hedgedBudgetQuote}" — what is your firm all-in budget ceiling, and does it need to cover copywriting and third-party hosting/SMS fees?`,
    });
  } else if (deferredPaymentQuote) {
    questions.push({
      id: 'q-budget-deferred',
      priority: 4,
      categoryLabel: 'Budget / Constraints',
      question: `Regarding "${deferredPaymentQuote}" — does Phase 1 need in-app payments (like Stripe) built in, and what is your approved budget range for the MVP?`,
    });
  } else if (!firmBudgetQuote) {
    questions.push({
      id: 'q-budget-missing',
      priority: 4,
      categoryLabel: 'Budget / Constraints',
      question: 'What budget range do you have allocated for this project so we can recommend the right scope and tech approach?',
    });
  }

  // Priority 5: Definition of Done / Tech Stack
  if (vagueDodQuote) {
    questions.push({
      id: 'q-dod-vague',
      priority: 5,
      categoryLabel: 'Definition of Done',
      question: `You mentioned "${vagueDodQuote}" — do you have 2–3 reference sites/apps you love, plus preferences on hosting, domain ownership, and launch acceptance criteria?`,
    });
  } else if (techStackHits.length === 0) {
    questions.push({
      id: 'q-dod-missing',
      priority: 5,
      categoryLabel: 'Definition of Done',
      question: 'Do you have a preferred platform, CMS, or hosting/domain setup, and what does a successful launch look like from your team’s perspective?',
    });
  }

  questions.sort((a, b) => a.priority - b.priority);
  const finalQuestions = questions.slice(0, 6);

  return {
    auditItems,
    briefFields: {
      projectGoal: confirmedGoalValue,
      targetPages: confirmedPagesValue,
      confirmedFeatures: confirmedFeaturesValue,
      timeline: confirmedTimelineValue,
      contentProvider: confirmedContentValue,
      budget: confirmedBudgetValue,
      definitionOfDone: confirmedDodValue,
    },
    checklist,
    questions: finalQuestions,
    vagueTerms,
    engineUsed: 'deterministic',
  };
}
