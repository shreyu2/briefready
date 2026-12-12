import { useMemo } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  Copy,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { BRIEF_FIELD_DEFINITIONS } from '../data/presets';

export default function SummaryTab({ analysis, onNotifyToast }) {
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

    return {
      confirmed,
      unclear,
      missing,
      rawScore,
      readiness,
      confirmedFields,
      tbcFields,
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

  const StatusIcon = summary.readiness.icon;

  return (
    <div className="space-y-4">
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
    </div>
  );
}
