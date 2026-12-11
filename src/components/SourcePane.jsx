import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Pencil,
  ScanEye,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { buildAnnotatedSegments } from '../utils/verifier';

export default function SourcePane({
  rawText,
  onChangeText,
  onAnalyze,
  analysis,
  isAnnotatedView,
  onToggleView,
  highlightedItemId,
  highlightTimestamp,
  validationError,
}) {
  const anchorRefs = useRef(new Map());
  const [pulseId, setPulseId] = useState(null);
  const [expandedVagueId, setExpandedVagueId] = useState(null);

  const segments = useMemo(() => {
    if (!analysis || !rawText) return [];
    return buildAnnotatedSegments(rawText, analysis.auditItems);
  }, [rawText, analysis]);

  const vagueTerms = useMemo(() => analysis?.vagueTerms || [], [analysis]);

  useEffect(() => {
    if (!highlightedItemId || !isAnnotatedView) return;

    const targetEl = anchorRefs.current.get(highlightedItemId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setPulseId(highlightedItemId);
      const timer = setTimeout(() => setPulseId(null), 2600);
      return () => clearTimeout(timer);
    }
  }, [highlightedItemId, highlightTimestamp, isAnnotatedView]);

  const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-stone-300/90 bg-white shadow-sm lg:h-[calc(100vh-116px)]">
      {/* Pane Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-700" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Raw Client Request</h2>
            <p className="text-[11px] text-slate-500">
              Source anchor · {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </p>
          </div>
        </div>

        {/* Toggle Edit vs Annotated Source View */}
        <div className="flex items-center rounded-lg border border-stone-300 bg-white p-0.5">
          <button
            type="button"
            onClick={() => onToggleView(false)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              !isAnnotatedView
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Pencil className="h-3 w-3" />
            Edit Input
          </button>
          <button
            type="button"
            onClick={() => onToggleView(true)}
            disabled={!analysis}
            title={!analysis ? 'Run Analyze Request first to view inline highlights' : 'View verified inline highlights'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
              isAnnotatedView && analysis
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ScanEye className="h-3 w-3" />
            Annotated Source View
          </button>
        </div>
      </div>

      {/* Validation Error */}
      {validationError && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
          {validationError}
        </div>
      )}

      {/* Main Content: Textarea or Annotated Source View */}
      <div className="editorial-scroll flex-1 overflow-y-auto p-4">
        {!isAnnotatedView || !analysis ? (
          <div className="flex h-full flex-col">
            <textarea
              value={rawText}
              onChange={(e) => onChangeText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  onAnalyze?.();
                }
              }}
              placeholder="Paste any messy client email, Slack DM, WhatsApp message, or discovery call notes here — or pick a Sample Preset above..."
              className="min-h-[240px] w-full flex-1 resize-none rounded-xl border border-stone-200 bg-[#FCFBF8] p-4 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                {analysis
                  ? 'Tip: Editing the request clears stale highlights until you re-analyze.'
                  : 'Press Cmd/Ctrl + Enter to analyze immediately.'}
              </span>
              <span className="font-mono text-[10px] text-slate-400">⌘/Ctrl + ↵</span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-900">
                  <span className="h-2.5 w-2.5 rounded-xs border border-emerald-500 bg-emerald-200" />
                  Confirmed Fact
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-900">
                  <span className="h-2.5 w-2.5 rounded-xs border border-amber-500 bg-amber-200" />
                  Unclear / Subjective Phrase
                </span>
              </div>
              <span className="text-slate-500">Click any audit card on the right to jump here</span>
            </div>

            {/* Annotated Source Text */}
            <div className="rounded-xl border border-stone-200 bg-[#FCFBF8] p-5 text-[15px] leading-[1.85] whitespace-pre-wrap text-slate-900">
              {segments.map((seg) => {
                if (seg.type === 'text') {
                  return <span key={seg.key}>{seg.text}</span>;
                }

                const isPulsing = seg.itemIds.includes(pulseId);
                const isConfirmed = seg.status === 'Confirmed';

                return (
                  <mark
                    key={seg.key}
                    ref={(el) => {
                      if (el) {
                        seg.itemIds.forEach((id) => anchorRefs.current.set(id, el));
                      }
                    }}
                    title={`${seg.status}: ${seg.label}`}
                    className={`rounded-sm px-1 py-0.5 transition-all ${
                      isConfirmed
                        ? 'border-b-2 border-emerald-500 bg-emerald-100/90 text-emerald-950'
                        : 'border-b-2 border-amber-500 bg-amber-100/90 text-amber-950'
                    } ${isPulsing ? 'anchor-pulse ring-2 ring-slate-900 ring-offset-1' : ''}`}
                  >
                    {seg.text}
                  </mark>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Vague Wording Detector Summary Bar */}
      <div className="border-t border-stone-200 bg-stone-50/90 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {vagueTerms.length > 0 ? (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            )}
            <span className="text-xs font-semibold tracking-wide text-slate-800 uppercase">
              Vague Wording Detector
            </span>
            <span className="rounded-full bg-stone-200/80 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
              {vagueTerms.length} {vagueTerms.length === 1 ? 'trap' : 'traps'}
            </span>
          </div>
          {!analysis && rawText.trim() && (
            <span className="text-[11px] text-slate-500">Click Analyze Request to scan</span>
          )}
        </div>

        {vagueTerms.length > 0 ? (
          <div className="mt-2.5 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {vagueTerms.map((item) => {
                const isExpanded = expandedVagueId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setExpandedVagueId(isExpanded ? null : item.id)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                      isExpanded
                        ? 'border-amber-600 bg-amber-200/80 text-amber-950'
                        : 'border-amber-300 bg-amber-100/70 text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    <span className="font-mono">"{item.matchedText}"</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Detail Box for Expanded Term (or auto-show first term for immediate clarity) */}
            {(() => {
              const activeTerm =
                vagueTerms.find((t) => t.id === expandedVagueId) || vagueTerms[0];
              return (
                <div className="rounded-lg border border-amber-200/90 bg-amber-50/80 p-2.5 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <div>
                      <p>
                        <span className="font-semibold">Scope trap ("{activeTerm.matchedText}"):</span>{' '}
                        {activeTerm.trap}
                      </p>
                      <p className="mt-1 text-[11px] text-amber-800">
                        <span className="font-semibold">Fix:</span> {activeTerm.clarification}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <p className="mt-1.5 text-xs text-slate-500">
            {analysis
              ? 'No common subjective buzzwords detected in this request.'
              : 'Scans for subjective traps like "modern", "quickly", "clean", "simple", "ASAP", "around", and "if possible".'}
          </p>
        )}
      </div>
    </section>
  );
}
