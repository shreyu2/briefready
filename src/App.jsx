import { useEffect, useRef, useState } from 'react';
import {
  ClipboardList,
  FileCheck2,
  MessageCircleQuestion,
  LayoutDashboard,
  Cpu,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_PRESETS } from './data/presets';
import { analyzeClientRequest } from './services/analyzer';
import { runDeterministicAnalysis } from './services/ruleEngine';
import { verifyAnalysis } from './utils/verifier';
import Header from './components/Header';
import SourcePane from './components/SourcePane';
import AuditTab from './components/AuditTab';
import BriefTab from './components/BriefTab';
import QuestionsTab from './components/QuestionsTab';
import SummaryTab from './components/SummaryTab';
import SettingsDrawer from './components/SettingsDrawer';

const STORAGE_KEY = 'briefready_workspace_v1';
const SETTINGS_KEY = 'briefready_llm_settings_v1';

function buildInitialWorkspace() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed.rawText === 'string') {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupted storage and start fresh
  }

  // Default landing experience: Sample 2 (Partial Scope Email) audited out-of-the-box
  const defaultPreset = SAMPLE_PRESETS[1];
  const initialRaw = runDeterministicAnalysis(defaultPreset.text);
  const initialAnalysis = verifyAnalysis(initialRaw, defaultPreset.text);

  return {
    rawText: defaultPreset.text,
    analysis: initialAnalysis,
    activeTab: 'summary',
    channelFormat: 'whatsapp',
    isAnnotatedView: true,
  };
}

function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // Ignore
  }
  return { provider: 'gemini', apiKey: '', model: '', baseUrl: 'https://api.openai.com/v1' };
}

export default function App() {
  const initial = useRef(buildInitialWorkspace()).current;

  const [rawText, setRawText] = useState(initial.rawText);
  const [analysis, setAnalysis] = useState(initial.analysis);
  const [activeTab, setActiveTab] = useState(initial.activeTab || 'summary');
  const [channelFormat, setChannelFormat] = useState(initial.channelFormat || 'whatsapp');
  const [isAnnotatedView, setIsAnnotatedView] = useState(
    Boolean(initial.analysis && initial.isAnnotatedView !== false)
  );

  const [llmSettings, setLlmSettings] = useState(loadSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [highlightedItemId, setHighlightedItemId] = useState(null);
  const [highlightTimestamp, setHighlightTimestamp] = useState(0);
  const [toastMessage, setToastMessage] = useState('');

  // Persist workspace edits to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          rawText,
          analysis,
          activeTab,
          channelFormat,
          isAnnotatedView,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [rawText, analysis, activeTab, channelFormat, isAnnotatedView]);

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(''), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const handleSaveSettings = (nextSettings) => {
    setLlmSettings(nextSettings);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(nextSettings));
    } catch {
      // Ignore
    }
    showToast(
      nextSettings.apiKey ? 'Optional AI key saved locally' : 'Switched to Zero-Key deterministic engine'
    );
  };

  const executeAnalysis = async (textToAnalyze) => {
    if (!textToAnalyze || !textToAnalyze.trim()) {
      setValidationError('Please paste a client request or click a Sample Preset above before analyzing.');
      setIsAnnotatedView(false);
      return;
    }

    setValidationError('');
    setIsAnalyzing(true);
    setHighlightedItemId(null);

    try {
      const result = await analyzeClientRequest(textToAnalyze, llmSettings);
      setAnalysis(result);
      setIsAnnotatedView(true);
      if (result.fallbackReason) {
        showToast(result.fallbackReason);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectPreset = (preset) => {
    setRawText(preset.text);
    setValidationError('');
    executeAnalysis(preset.text);
  };

  const handleChangeText = (nextText) => {
    setRawText(nextText);
    if (validationError && nextText.trim()) {
      setValidationError('');
    }
    // If user edits the raw text manually, clear stale analysis highlights until re-analyzed
    if (analysis) {
      setAnalysis(null);
      setHighlightedItemId(null);
    }
  };

  const handleClear = () => {
    setRawText('');
    setAnalysis(null);
    setValidationError('');
    setHighlightedItemId(null);
    setIsAnnotatedView(false);
    setActiveTab('summary');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    showToast('Workspace cleared');
  };

  const handleAnchorClick = (itemId) => {
    setIsAnnotatedView(true);
    setHighlightedItemId(itemId);
    setHighlightTimestamp(Date.now());
  };

  const handleUpdateBriefField = (fieldKey, nextValue) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        briefFields: {
          ...prev.briefFields,
          [fieldKey]: nextValue,
        },
      };
    });
  };

  const handleToggleChecklist = (itemId) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checklist: prev.checklist.map((item) =>
          item.id === itemId ? { ...item, checked: !item.checked } : item
        ),
      };
    });
  };

  const handleEditChecklistText = (itemId, nextText) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checklist: prev.checklist.map((item) =>
          item.id === itemId ? { ...item, text: nextText } : item
        ),
      };
    });
  };

  const handleAddChecklistItem = (text) => {
    const isTbc = /^\[TBC\]/i.test(text) || /to be confirmed/i.test(text);
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checklist: [
          ...prev.checklist,
          {
            id: `chk-custom-${Date.now()}`,
            text,
            confirmed: !isTbc,
            checked: false,
            exactQuote: null,
          },
        ],
      };
    });
  };

  const handleDeleteChecklistItem = (itemId) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checklist: prev.checklist.filter((item) => item.id !== itemId),
      };
    });
  };

  const handleUpdateQuestion = (questionId, nextQuestionText) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === questionId ? { ...q, question: nextQuestionText } : q
        ),
      };
    });
  };

  const hasCustomKey = Boolean(llmSettings?.apiKey?.trim() || import.meta.env?.VITE_LLM_API_KEY?.trim());

  const tabs = [
    { id: 'summary', label: 'Summary', icon: LayoutDashboard },
    { id: 'audit', label: 'Requirement Audit', icon: ClipboardList },
    { id: 'brief', label: 'Fact-Only Brief & Checklist', icon: FileCheck2 },
    { id: 'questions', label: 'Client Questions', icon: MessageCircleQuestion },
  ];

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-slate-900">
      <Header
        rawText={rawText}
        onSelectPreset={handleSelectPreset}
        onAnalyze={() => executeAnalysis(rawText)}
        onClear={handleClear}
        isAnalyzing={isAnalyzing}
        hasCustomKey={hasCustomKey}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Split-Screen Workspace */}
      <main className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 px-4 py-4 sm:px-6 lg:grid-cols-12">
        {/* Left Pane: Raw Client Request (Source Anchor) */}
        <div className="lg:col-span-5">
          <SourcePane
            rawText={rawText}
            onChangeText={handleChangeText}
            onAnalyze={() => executeAnalysis(rawText)}
            analysis={analysis}
            isAnnotatedView={isAnnotatedView}
            onToggleView={setIsAnnotatedView}
            highlightedItemId={highlightedItemId}
            highlightTimestamp={highlightTimestamp}
            validationError={validationError}
          />
        </div>

        {/* Right Pane: Structured Brief Audit */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-stone-300/90 bg-white shadow-sm lg:col-span-7 lg:h-[calc(100vh-116px)]">
          {/* Tabs Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50/80 px-4 pt-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-slate-900 text-slate-900'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {analysis && (
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                <Cpu className="h-3 w-3 text-slate-500" />
                <span>
                  {analysis.engineUsed === 'ai-verified'
                    ? 'AI Mode + Substring Verifier'
                    : 'Deterministic NLP Engine'}
                </span>
              </div>
            )}
          </div>

          {/* Tab Body */}
          <div className="editorial-scroll flex-1 overflow-y-auto p-4 sm:p-5">
            {!analysis ? (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50/50 p-8 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-amber-300">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-serif text-lg font-semibold text-slate-900">
                  Ready to Audit Your Client Request
                </h3>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600">
                  Paste any messy email, chat message, or DM in the left pane and click{' '}
                  <strong className="text-slate-900">Analyze Request</strong>, or pick one of the
                  Sample Presets in the top bar.
                </p>
                <button
                  type="button"
                  onClick={() => executeAnalysis(rawText)}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Analyze Request Now
                </button>
              </div>
            ) : activeTab === 'summary' ? (
              <SummaryTab analysis={analysis} onNotifyToast={showToast} />
            ) : activeTab === 'audit' ? (
              <AuditTab
                analysis={analysis}
                onAnchorClick={handleAnchorClick}
                activeHighlightId={highlightedItemId}
              />
            ) : activeTab === 'brief' ? (
              <BriefTab
                briefFields={analysis.briefFields}
                onUpdateBriefField={handleUpdateBriefField}
                checklist={analysis.checklist}
                onToggleChecklist={handleToggleChecklist}
                onEditChecklistText={handleEditChecklistText}
                onAddChecklistItem={handleAddChecklistItem}
                onDeleteChecklistItem={handleDeleteChecklistItem}
                rawText={rawText}
                onNotifyToast={showToast}
              />
            ) : (
              <QuestionsTab
                questions={analysis.questions}
                briefFields={analysis.briefFields}
                channelFormat={channelFormat}
                onChangeChannelFormat={setChannelFormat}
                onUpdateQuestion={handleUpdateQuestion}
                onNotifyToast={showToast}
              />
            )}
          </div>
        </section>
      </main>

      {/* Optional Non-Blocking Settings Drawer */}
      <SettingsDrawer
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={llmSettings}
        onSaveSettings={handleSaveSettings}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed right-5 bottom-5 z-50 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
