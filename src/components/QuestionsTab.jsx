import { useMemo, useState } from 'react';
import { Copy, Check, MessageSquare, Mail, Pencil } from 'lucide-react';
import { formatQuestionsForChannel } from '../utils/formatters';
import { BRIEF_FIELD_DEFINITIONS } from '../data/presets';

function buildFullClientReply(questions, channelFormat, briefFields) {
  if (!briefFields) {
    return formatQuestionsForChannel(questions, channelFormat);
  }

  const confirmedSummary = BRIEF_FIELD_DEFINITIONS.filter(
    (f) => briefFields[f.key] && briefFields[f.key] !== 'To be confirmed'
  ).map((f) => `${f.label}: ${briefFields[f.key]}`);

  if (channelFormat === 'email') {
    const lines = [
      'Subject: Quick clarification questions to finalize scope & quote',
      '',
      'Hi there,',
      '',
      'Thanks for sharing the project details! Based on your note, here is what I have locked in so far:',
      ...(confirmedSummary.length > 0
        ? confirmedSummary.map((item) => `• ${item}`)
        : ['• Initial project inquiry received']),
      '',
      'Before I send over a fixed-price quote and timeline breakdown, could you quickly confirm these details?',
      '',
      ...questions.map((q, i) => `${i + 1}. [${q.categoryLabel}] ${q.question}`),
      '',
      'As soon as you reply with these details, I will send over the finalized scope and next steps.',
      '',
      'Best regards,',
    ];
    return lines.join('\n');
  }

  const lines = [
    'Hey! Thanks for reaching out — excited to help with this.',
    ...(confirmedSummary.length > 0
      ? ['', `Here’s what I’ve noted so far: ${confirmedSummary.join(' | ')}.`]
      : []),
    '',
    'Before I lock in the final quote & timeline, could you confirm a few quick details?',
    '',
    ...questions.map((q, i) => `${i + 1}) ${q.question}`),
    '',
    'Once confirmed, I’ll share the exact breakdown and milestones right away!',
  ];
  return lines.join('\n');
}

export default function QuestionsTab({
  questions,
  briefFields,
  channelFormat,
  onChangeChannelFormat,
  onUpdateQuestion,
  onNotifyToast,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftQuestion, setDraftQuestion] = useState('');
  const [copied, setCopied] = useState(false);

  const formattedMessage = useMemo(
    () => buildFullClientReply(questions, channelFormat, briefFields),
    [questions, channelFormat, briefFields]
  );

  const startEdit = (q) => {
    setEditingId(q.id);
    setDraftQuestion(q.question);
  };

  const commitEdit = (id) => {
    const trimmed = draftQuestion.trim();
    if (trimmed) {
      onUpdateQuestion(id, trimmed);
    }
    setEditingId(null);
  };

  const handleCopyQuestions = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = formattedMessage;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onNotifyToast?.(
      channelFormat === 'email'
        ? 'Ready-to-send email reply copied!'
        : 'Ready-to-send WhatsApp / Slack reply copied!'
    );
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Header & Channel Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/90 p-3.5">
        <div>
          <h3 className="text-xs font-bold tracking-wider text-slate-800 uppercase">
            Blocker-Ranked Questions ({questions.length})
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Priority: 1. Core Scope → 2. Timeline → 3. Content → 4. Budget → 5. Definition of Done
          </p>
        </div>

        <div className="flex items-center rounded-lg border border-stone-300 bg-white p-0.5">
          <button
            type="button"
            onClick={() => onChangeChannelFormat('whatsapp')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              channelFormat === 'whatsapp'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            WhatsApp / Slack
          </button>
          <button
            type="button"
            onClick={() => onChangeChannelFormat('email')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              channelFormat === 'email'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Email (Formal)
          </button>
        </div>
      </div>

      {/* Inline-Editable Ranked Question Cards */}
      <div className="space-y-2.5">
        {questions.map((q, index) => {
          const isEditing = editingId === q.id;
          return (
            <div
              key={q.id}
              className="group rounded-xl border border-stone-200 bg-white p-3.5 transition-colors hover:border-stone-300"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 font-mono text-[11px] font-bold text-white">
                    {index + 1}
                  </span>
                  <span className="rounded-md border border-stone-200 bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    P{q.priority} · {q.categoryLabel}
                  </span>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(q)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-stone-100 hover:text-slate-800"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                )}
              </div>

              <div className="mt-2 pl-7">
                {isEditing ? (
                  <textarea
                    rows={2}
                    autoFocus
                    value={draftQuestion}
                    onChange={(e) => setDraftQuestion(e.target.value)}
                    onBlur={() => commitEdit(q.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        commitEdit(q.id);
                      }
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="w-full rounded-lg border border-slate-400 bg-white p-2 text-xs leading-relaxed text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                ) : (
                  <p
                    onClick={() => startEdit(q)}
                    title="Click to edit question"
                    className="cursor-pointer text-sm leading-relaxed text-slate-800"
                  >
                    {q.question}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ready-to-Send Client Reply Preview + Copy Button */}
      <div className="overflow-hidden rounded-xl border border-stone-300 bg-[#FCFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-100/80 px-4 py-2.5">
          <span className="text-xs font-semibold text-slate-800">
            {channelFormat === 'email'
              ? 'Ready-to-Send Email Reply (Verified Scope Recap + Questions)'
              : 'Ready-to-Send WhatsApp / Slack Reply (Verified Scope Recap + Questions)'}
          </span>
          <button
            type="button"
            onClick={handleCopyQuestions}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Client Reply
              </>
            )}
          </button>
        </div>

        <pre className="overflow-x-auto p-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-800">
          {formattedMessage}
        </pre>
      </div>
    </div>
  );
}
