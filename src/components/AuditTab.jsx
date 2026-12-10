import { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  LocateFixed,
  ShieldCheck,
} from 'lucide-react';
import { AUDIT_CATEGORIES } from '../data/presets';

const STATUS_STYLES = {
  Confirmed: {
    badge: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    card: 'border-emerald-200/80 bg-white hover:border-emerald-400',
    quotePill: 'border-emerald-300 bg-emerald-50/90 text-emerald-900 hover:bg-emerald-100',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  Unclear: {
    badge: 'border-amber-300 bg-amber-50 text-amber-800',
    card: 'border-amber-200/90 bg-white hover:border-amber-400',
    quotePill: 'border-amber-300 bg-amber-50/90 text-amber-900 hover:bg-amber-100',
    icon: AlertCircle,
    iconColor: 'text-amber-600',
  },
  Missing: {
    badge: 'border-rose-300 bg-rose-50 text-rose-800',
    card: 'border-rose-200/80 bg-rose-50/20',
    quotePill: '',
    icon: HelpCircle,
    iconColor: 'text-rose-600',
  },
};

export default function AuditTab({ analysis, onAnchorClick, activeHighlightId }) {
  const [statusFilter, setStatusFilter] = useState('All');

  const items = analysis?.auditItems || [];
  const counts = {
    All: items.length,
    Confirmed: items.filter((i) => i.status === 'Confirmed').length,
    Unclear: items.filter((i) => i.status === 'Unclear').length,
    Missing: items.filter((i) => i.status === 'Missing').length,
  };

  const verificationReport = analysis?.verificationReport || {
    verifiedQuotes: 0,
    downgradedCount: 0,
  };

  return (
    <div className="space-y-4">
      {/* Verification Guardrail & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/80 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', 'Confirmed', 'Unclear', 'Missing'].map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-stone-300 bg-white text-slate-700 hover:bg-stone-100'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-stone-200 text-slate-700'
                  }`}
                >
                  {counts[status]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-medium text-emerald-900">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          <span>
            {verificationReport.verifiedQuotes} verbatim{' '}
            {verificationReport.verifiedQuotes === 1 ? 'quote' : 'quotes'} verified
            {verificationReport.downgradedCount > 0
              ? ` · ${verificationReport.downgradedCount} ungrounded downgraded`
              : ''}
          </span>
        </div>
      </div>

      {/* Categorized Audit Groups */}
      <div className="space-y-5">
        {AUDIT_CATEGORIES.map((cat) => {
          const catItems = items.filter(
            (i) => i.category === cat.id && (statusFilter === 'All' || i.status === statusFilter)
          );
          if (catItems.length === 0) return null;

          return (
            <div key={cat.id} className="space-y-2">
              <div className="flex items-baseline justify-between border-b border-stone-200 pb-1.5">
                <h3 className="text-xs font-bold tracking-wider text-slate-800 uppercase">
                  {cat.label}
                </h3>
                <span className="text-[11px] text-slate-500">{cat.description}</span>
              </div>

              <div className="space-y-2">
                {catItems.map((item) => {
                  const style = STATUS_STYLES[item.status] || STATUS_STYLES.Missing;
                  const StatusIcon = style.icon;
                  const isAnchorable =
                    (item.status === 'Confirmed' || item.status === 'Unclear') &&
                    Boolean(item.exactQuote);
                  const isHighlighted = activeHighlightId === item.id;

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (isAnchorable) onAnchorClick(item.id);
                      }}
                      className={`rounded-xl border p-3.5 transition-all ${style.card} ${
                        isAnchorable ? 'cursor-pointer' : ''
                      } ${isHighlighted ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusIcon className={`h-4 w-4 shrink-0 ${style.iconColor}`} />
                          <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      {item.status === 'Confirmed' && item.value && (
                        <p className="mt-1.5 pl-6 text-xs font-medium text-slate-800">
                          Confirmed fact: <span className="text-emerald-900">{item.value}</span>
                        </p>
                      )}

                      {item.rationale && (
                        <p className="mt-1 pl-6 text-xs leading-relaxed text-slate-600">
                          {item.rationale}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-6">
                        {isAnchorable ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAnchorClick(item.id);
                            }}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition-colors ${style.quotePill}`}
                          >
                            <LocateFixed className="h-3 w-3 shrink-0" />
                            <span>"{item.exactQuote}"</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[11px] text-rose-800">
                            No quote invented · To be confirmed
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
