import { Sparkles, RotateCcw, SlidersHorizontal, ShieldCheck, Loader2 } from 'lucide-react';
import { SAMPLE_PRESETS } from '../data/presets';

export default function Header({
  rawText,
  onSelectPreset,
  onAnalyze,
  onClear,
  isAnalyzing,
  hasCustomKey,
  onOpenSettings,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-300/80 bg-[#FBF9F5]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-300 shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                BriefReady
              </h1>
              <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-700 uppercase">
                Zero-Assumption Project Brief Auditor
              </span>
            </div>
          </div>
        </div>

        {/* Sample Presets + Primary Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-lg border border-stone-300/90 bg-stone-100/80 p-1 lg:flex">
            <span className="px-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Samples:
            </span>
            {SAMPLE_PRESETS.map((preset) => {
              const isActive = rawText.trim() === preset.text.trim();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  title={preset.description}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              title="Optional AI Engine Settings"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                hasCustomKey
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-stone-300 bg-white text-slate-700 hover:bg-stone-100'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{hasCustomKey ? 'AI Mode Ready' : 'Engine'}</span>
            </button>

            <button
              type="button"
              onClick={onClear}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>

            <button
              type="button"
              onClick={onAnalyze}
              disabled={isAnalyzing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Auditing...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Analyze Request
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Quick Presets Row */}
        <div className="flex w-full flex-wrap items-center gap-1.5 lg:hidden">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Quick Load:
          </span>
          {SAMPLE_PRESETS.map((preset) => {
            const isActive = rawText.trim() === preset.text.trim();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`cursor-pointer rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-stone-300 bg-white text-slate-700 hover:bg-stone-100'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
