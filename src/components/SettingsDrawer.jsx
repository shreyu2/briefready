import { useState } from 'react';
import { X, Cpu, ShieldAlert, Check } from 'lucide-react';

export default function SettingsDrawer({ isOpen, onClose, settings, onSaveSettings }) {
  const [provider, setProvider] = useState(settings?.provider || 'gemini');
  const [apiKey, setApiKey] = useState(settings?.apiKey || '');
  const [model, setModel] = useState(settings?.model || '');
  const [baseUrl, setBaseUrl] = useState(settings?.baseUrl || 'https://api.openai.com/v1');

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    onSaveSettings({
      provider,
      apiKey: apiKey.trim(),
      model: model.trim(),
      baseUrl: baseUrl.trim() || 'https://api.openai.com/v1',
    });
    onClose();
  };

  const handleClearKey = () => {
    setApiKey('');
    onSaveSettings({
      provider,
      apiKey: '',
      model: '',
      baseUrl: 'https://api.openai.com/v1',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-stone-300 bg-[#FBF9F5] shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-slate-800" />
            <h2 className="text-sm font-semibold text-slate-900">Extraction Engine Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-stone-200/70 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-1 flex-col justify-between overflow-y-auto p-5">
          <div className="space-y-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-900">
              <p className="font-semibold">Zero-Key Mode Always Enabled</p>
              <p className="mt-1 leading-relaxed text-emerald-800">
                BriefReady runs a deterministic JavaScript NLP/regex engine out-of-the-box with zero
                API keys. Optionally add a Gemini or OpenAI-compatible key below to enable Primary AI
                JSON extraction (still protected by our verbatim substring guardrail).
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Provider</label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {['gemini', 'openai'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setProvider(item)}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      provider === item
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-stone-300 bg-white text-slate-700 hover:bg-stone-100'
                    }`}
                  >
                    {item === 'gemini' ? 'Google Gemini' : 'OpenAI-Compatible'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Optional API Key (stored locally in browser)
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={provider === 'gemini' ? 'AIza...' : 'sk-...'}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Model Override (optional)
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            {provider === 'openai' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">Base URL</label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            )}

            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p className="leading-relaxed">
                <strong>Anti-Hallucination Guardrail:</strong> Even in AI mode, any quote not found
                verbatim in the source text is automatically downgraded to <code>Missing</code> /{' '}
                <code>To be confirmed</code>.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-stone-200 pt-4">
            <button
              type="button"
              onClick={handleClearKey}
              className="cursor-pointer text-xs font-medium text-rose-700 hover:underline"
            >
              Remove Key (Use Zero-Key Engine)
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Check className="h-3.5 w-3.5" />
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
