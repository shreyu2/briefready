import { useMemo, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  Clock,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { BRIEF_FIELD_DEFINITIONS } from '../data/presets';

const SOW_CLAUSE_MAP = {
  'fast loading': {
    title: 'Performance Acceptance Clause',
    clause:
      'Performance is defined as achieving a Google Lighthouse Desktop Performance score of 90+ on the production staging URL at handoff.',
  },
  modern: {
    title: 'Design Direction & Revision Cap Clause',
    clause:
      'Visual direction will be anchored to up to 3 client-approved reference sites prior to UI build, with up to 2 rounds of consolidated design revisions included.',
  },
  'look clean': {
    title: 'Visual Acceptance Clause',
    clause:
      'UI layout follows a single agreed wireframe and component style guide signed off before frontend development begins.',
  },
  'keep it simple': {
    title: 'Phase 1 MVP Boundary Clause',
    clause:
      'Phase 1 includes only the explicitly itemized screens and user flows listed in this brief; additional workflows will be quoted as a separate Phase 2 change order.',
  },
  'work on phones': {
    title: 'Responsive Breakpoint Clause',
    clause:
      'Delivered as a mobile-responsive web application tested on current iOS Safari and Android Chrome viewports (375px–1440px); native App Store binaries are excluded.',
  },
  around: {
    title: 'Fixed Ceiling & Out-of-Scope Clause',
    clause:
      'Total fee covers only the confirmed deliverables listed above; third-party hosting, domain registration, and post-handoff copy rewrites are billed separately.',
  },
};

export default function SummaryTab({ analysis, onNotifyToast }) {
  const [copiedClauseIdx, setCopiedClauseIdx] = useState(null);

  const summary = useMemo(() => {
    const items = analysis?.auditItems || [];
    const confirmed = items.filter((i) => i.status === 'Confirmed');
    const unclear = items.filter((i) => i.status === 'Unclear');
    const missing = items.filter((i) => i.status === 'Missing');
    const total = items.length || 1;

    const rawScore = Math.round(
      ((confirmed.length * 1 + unclear.length * 0.4) / total) * 100
    );

    const readiness =
      rawScore >= 75 && missing.length === 0
        ? {
            label: 'Ready to Quote',
            badge: 'border-emerald-300 bg-emerald-50 text-emerald-900',
            icon: CheckCircle2,
            guidance: 'All core scoping dimensions are backed by verified client statements.',
          }
        : rawScore >= 40
        ? {
            label: 'Partial Scope — Clarify Before Quoting',
            badge: 'border-amber-300 bg-amber-50 text-amber-900',
            icon: Clock,
            guidance: `${missing.length} missing decision(s) and ${unclear.length} ambiguous phrase(s) must be confirmed before locking price or timeline.`,
          }
        : {
            label: 'High Risk — Discovery Required',
            badge: 'border-rose-300 bg-rose-50 text-rose-900',
            icon: XCircle,
            guidance: 'Too few verified facts to estimate safely. Send the Client Questions tab before scoping.',
          };

    const confirmedFields = BRIEF_FIELD_DEFINITIONS.filter(
      (f) => analysis?.briefFields?.[f.key] && analysis.briefFields[f.key] !== 'To be confirmed'
    );
    const tbcFields = BRIEF_FIELD_DEFINITIONS.filter(
      (f) => !analysis?.briefFields?.[f.key] || analysis.briefFields[f.key] === 'To be confirmed'
    );

    // Deterministic Freelancer Conflict & Margin Alerts
    const riskAlerts = [];
    const hasVendorCopy = items.some((i) => i.id === 'audit-content-vendor');
    const pageItem = items.find((i) => i.id === 'audit-deliv-count');
    const budgetItem = items.find((i) => i.category === 'budget' && i.exactQuote);
    const timelineItem = items.find((i) => i.category === 'timeline' && i.status === 'Confirmed');
    const clientAssetItem = items.find((i) => i.id === 'audit-content-client');

    if (hasVendorCopy && (pageItem || budgetItem)) {
      riskAlerts.push({
        id: 'risk-copy-margin',
        title: 'Margin Trap: Multi-Page Copywriting Inside Soft Budget',
        detail: `Client requested builder-written copy (${
          pageItem ? pageItem.exactQuote : 'multiple views'
        })${
          budgetItem ? ` alongside "${budgetItem.exactQuote}"` : ''
        }. Full copywriting often consumes 35–50% of small budgets—itemise copywriting separately and cap revisions at 1–2 rounds.`,
      });
    }

    if (clientAssetItem && timelineItem) {
      riskAlerts.push({
        id: 'risk-asset-sla',
        title: 'Dependency Risk: Client Assets Tied to Fixed Deadline',
        detail: `Client noted "${clientAssetItem.exactQuote}" with target "${timelineItem.value}". Lock a written asset-handoff cutoff date (at least 7 days pre-launch) so late files automatically shift the launch date.`,
      });
    }

    if (items.some((i) => i.id === 'audit-deliv-platform-unclear')) {
      riskAlerts.push({
        id: 'risk-dual-platform',
        title: 'Scope Multiplier: Dual Mobile Platforms ("iOS and Android")',
        detail:
          'Supporting both iOS and Android doubles QA and store submission overhead. Confirm whether an MVP web app or single-platform launch is acceptable first.',
      });
    }

    // Match SOW Defense Clauses from detected vague terms
    const sowClauses = [];
    const seenTitles = new Set();
    for (const term of analysis?.vagueTerms || []) {
      const key = Object.keys(SOW_CLAUSE_MAP).find((k) =>
        term.matchedText.toLowerCase().includes(k)
      );
      if (key && !seenTitles.has(SOW_CLAUSE_MAP[key].title)) {
        seenTitles.add(SOW_CLAUSE_MAP[key].title);
        sowClauses.push({
          trigger: term.matchedText,
          ...SOW_CLAUSE_MAP[key],
        });
      }
    }

    return {
      confirmed,
      unclear,
      missing,
      rawScore,
      readiness,
      confirmedFields,
      tbcFields,
      riskAlerts,
      sowClauses,
      vagueCount: (analysis?.vagueTerms || []).length,
      questionCount: (analysis?.questions || []).length,
    };
  }, [analysis]);

  const handleCopySummary = async () => {
    const lines = [
      `# Executive Brief Summary`,
      `**Scope Readiness:** ${summary.readiness.label} (${summary.rawScore}%)`,
      `**Audit Breakdown:** ${summary.confirmed.length} Confirmed · ${summary.unclear.length} Unclear · ${summary.missing.length} Missing · ${summary.vagueCount} Scope Traps`,
      ``,
      `## Verified Facts (${summary.confirmedFields.length}/${BRIEF_FIELD_DEFINITIONS.length})`,
      ...(summary.confirmedFields.length > 0
        ? summary.confirmedFields.map(
            (f) => `- **${f.label}:** ${analysis.briefFields[f.key]}`
          )
        : [`- None confirmed yet (all fields require client confirmation).`]),
      ``,
      `## Open Blockers (${summary.tbcFields.length} To Be Confirmed)`,
      ...(summary.tbcFields.length > 0
        ? summary.tbcFields.map((f) => `- **${f.label}:** To be confirmed`)
        : [`- None`]),
      ...(summary.riskAlerts.length > 0
        ? [
            ``,
            `## Freelancer Scope & Margin Alerts`,
            ...summary.riskAlerts.map((r) => `- **${r.title}:** ${r.detail}`),
          ]
        : []),
      ``,
      `**Next Action:** ${summary.readiness.guidance}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotifyToast?.('Executive summary copied to clipboard');
    } catch {
      onNotifyToast?.('Could not copy summary');
    }
  };

  const handleCopyClause = async (clauseText, idx) => {
    try {
      await navigator.clipboard.writeText(clauseText);
      setCopiedClauseIdx(idx);
      onNotifyToast?.('SOW defense clause copied!');
      setTimeout(() => setCopiedClauseIdx(null), 2000);
    } catch {
      onNotifyToast?.('Could not copy clause');
    }
  };

  const StatusIcon = summary.readiness.icon;

  return (
    <div className="space-y-4">
      {/* Top Readiness Banner */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/80 p-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${summary.readiness.badge}`}
            >
              <StatusIcon className="h-3.5 w-3.5" />
              {summary.readiness.label}
            </span>
            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
              Readiness: {summary.rawScore}%
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">{summary.readiness.guidance}</p>
        </div>

        <button
          type="button"
          onClick={handleCopySummary}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-stone-100"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Summary
        </button>
      </div>

      {/* 3-Metric Breakdown Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            Confirmed Facts
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-950">
            {summary.confirmed.length}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-800">Backed by verbatim quotes</p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            Unclear / Traps
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-950">
            {summary.unclear.length}
          </p>
          <p className="mt-0.5 text-[11px] text-amber-800">
            {summary.vagueCount} subjective wording trap(s)
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-900">
            <HelpCircle className="h-4 w-4 text-rose-700" />
            Missing Decisions
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-rose-950">
            {summary.missing.length}
          </p>
          <p className="mt-0.5 text-[11px] text-rose-800">
            {summary.questionCount} client question(s) queued
          </p>
        </div>
      </div>

      {/* Freelancer Commercial & Margin Risk Alerts */}
      {summary.riskAlerts.length > 0 && (
        <div className="rounded-xl border border-amber-300/90 bg-amber-50/70 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-amber-950 uppercase">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            Freelancer Margin & Timeline Protections ({summary.riskAlerts.length})
          </div>
          <div className="mt-2.5 space-y-2">
            {summary.riskAlerts.map((alert) => (
              <div
                key={alert.id}
                className="rounded-lg border border-amber-200 bg-white/90 p-2.5 text-xs"
              >
                <p className="font-semibold text-slate-900">{alert.title}</p>
                <p className="mt-0.5 leading-relaxed text-slate-600">{alert.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Side-by-Side Grounded Facts vs Open Blockers */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-3.5">
          <h3 className="text-xs font-semibold tracking-wide text-slate-800 uppercase">
            Verified Scope Snapshot ({summary.confirmedFields.length})
          </h3>
          {summary.confirmedFields.length > 0 ? (
            <dl className="mt-2.5 space-y-2 text-xs">
              {summary.confirmedFields.map((field) => (
                <div key={field.key} className="rounded-lg bg-stone-50 p-2">
                  <dt className="font-semibold text-slate-700">{field.label}</dt>
                  <dd className="mt-0.5 text-slate-900">{analysis.briefFields[field.key]}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              No brief fields confirmed yet — every field remains marked &ldquo;To be confirmed&rdquo;.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-3.5">
          <h3 className="text-xs font-semibold tracking-wide text-slate-800 uppercase">
            Unresolved &ldquo;To Be Confirmed&rdquo; ({summary.tbcFields.length})
          </h3>
          {summary.tbcFields.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-xs">
              {summary.tbcFields.map((field) => (
                <li
                  key={field.key}
                  className="flex items-center justify-between rounded-lg border border-stone-200/80 bg-stone-50/60 px-2.5 py-1.5"
                >
                  <span className="font-medium text-slate-800">{field.label}</span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-900">
                    To be confirmed
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-emerald-700">
              All brief fields have verified values.
            </p>
          )}
        </div>
      </div>

      {/* Ready-to-Paste SOW Defense Clauses */}
      {summary.sowClauses.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-800 uppercase">
            <Scale className="h-4 w-4 text-slate-700" />
            Recommended SOW Defense Clauses ({summary.sowClauses.length})
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Paste these measurable acceptance terms into your quote to neutralize subjective client wording.
          </p>
          <div className="mt-2.5 space-y-2">
            {summary.sowClauses.map((item, idx) => (
              <div
                key={item.title}
                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-stone-200 bg-white p-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-900">{item.title}</span>
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] text-amber-900">
                      Triggered by &ldquo;{item.trigger}&rdquo;
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700">&ldquo;{item.clause}&rdquo;</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyClause(item.clause, idx)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-stone-300 bg-stone-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-stone-100"
                >
                  {copiedClauseIdx === idx ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy Clause
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
