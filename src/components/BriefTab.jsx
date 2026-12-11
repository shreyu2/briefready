import { useState } from 'react';
import {
  Copy,
  Check,
  Pencil,
  Plus,
  Trash2,
  ShieldCheck,
  CheckSquare,
  Square,
} from 'lucide-react';
import { BRIEF_FIELD_DEFINITIONS } from '../data/presets';
import { TBC_VALUE } from '../utils/verifier';
import { formatBriefAsMarkdown } from '../utils/formatters';

export default function BriefTab({
  briefFields,
  onUpdateBriefField,
  checklist,
  onToggleChecklist,
  onEditChecklistText,
  onAddChecklistItem,
  onDeleteChecklistItem,
  rawText,
  onNotifyToast,
}) {
  const [editingFieldKey, setEditingFieldKey] = useState(null);
  const [draftFieldValue, setDraftFieldValue] = useState('');
  const [editingCheckId, setEditingCheckId] = useState(null);
  const [draftCheckText, setDraftCheckText] = useState('');
  const [newCheckText, setNewCheckText] = useState('');
  const [copied, setCopied] = useState(false);

  const startFieldEdit = (key, currentValue) => {
    setEditingFieldKey(key);
    setDraftFieldValue(currentValue === TBC_VALUE ? '' : currentValue);
  };

  const commitFieldEdit = (key) => {
    const trimmed = draftFieldValue.trim();
    onUpdateBriefField(key, trimmed || TBC_VALUE);
    setEditingFieldKey(null);
  };

  const startCheckEdit = (item) => {
    setEditingCheckId(item.id);
    setDraftCheckText(item.text);
  };

  const commitCheckEdit = (id) => {
    const trimmed = draftCheckText.trim();
    if (trimmed) {
      onEditChecklistText(id, trimmed);
    }
    setEditingCheckId(null);
  };

  const handleAddChecklist = (e) => {
    e.preventDefault();
    const trimmed = newCheckText.trim();
    if (!trimmed) return;
    onAddChecklistItem(trimmed);
    setNewCheckText('');
  };

  const handleCopyMarkdown = async () => {
    const md = formatBriefAsMarkdown(briefFields, checklist, rawText);
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      // Fallback for non-HTTPS clipboard environments
      const textarea = document.createElement('textarea');
      textarea.value = md;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onNotifyToast?.('Brief copied as Markdown!');
    setTimeout(() => setCopied(false), 2000);
  };

  const confirmedChecklist = checklist.filter((item) => item.confirmed);
  const tbcChecklist = checklist.filter((item) => !item.confirmed);

  return (
    <div className="space-y-6">
      {/* Grounding Banner & Copy Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/90 p-3.5">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <div className="text-xs">
            <p className="font-semibold text-slate-900">Strict Grounding Active</p>
            <p className="text-slate-600">
              Only verified facts populate fields. Unresolved items stay{' '}
              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-900">
                To be confirmed
              </span>{' '}
              until you edit them inline.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyMarkdown}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Brief (Markdown)
            </>
          )}
        </button>
      </div>

      {/* Inline-Editable Brief Fields */}
      <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white">
        {BRIEF_FIELD_DEFINITIONS.map((def) => {
          const val = briefFields?.[def.key] || TBC_VALUE;
          const isTbc = val.toLowerCase() === TBC_VALUE.toLowerCase();
          const isEditing = editingFieldKey === def.key;

          return (
            <div key={def.key} className="group px-4 py-3 transition-colors hover:bg-stone-50/60">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <span className="w-44 shrink-0 pt-0.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                  {def.label}
                </span>

                <div className="flex flex-1 items-center justify-between gap-2">
                  {isEditing ? (
                    <div className="flex w-full items-center gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={draftFieldValue}
                        placeholder="Enter confirmed detail (leave blank for To be confirmed)"
                        onChange={(e) => setDraftFieldValue(e.target.value)}
                        onBlur={() => commitFieldEdit(def.key)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitFieldEdit(def.key);
                          if (e.key === 'Escape') setEditingFieldKey(null);
                        }}
                        className="w-full rounded-md border border-slate-400 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startFieldEdit(def.key, val)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
                    >
                      {isTbc ? (
                        <span className="inline-flex items-center rounded-md border border-amber-300/90 bg-amber-50 px-2.5 py-1 font-mono text-xs font-medium text-amber-900">
                          To be confirmed
                        </span>
                      ) : (
                        <span className="text-sm font-medium text-slate-900">{val}</span>
                      )}

                      <span className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-400 opacity-0 transition-opacity group-hover:opacity-100">
                        <Pencil className="h-3 w-3" />
                        Edit
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Deliverables Checklist */}
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Deliverables Checklist</h3>
            <p className="text-xs text-slate-500">
              {confirmedChecklist.length} confirmed · {tbcChecklist.length} pending confirmation
            </p>
          </div>
        </div>

        {/* Confirmed Items */}
        {confirmedChecklist.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-emerald-800 uppercase">
              Confirmed Deliverables
            </p>
            {confirmedChecklist.map((item) => (
              <ChecklistRow
                key={item.id}
                item={item}
                isEditing={editingCheckId === item.id}
                draftText={draftCheckText}
                onChangeDraft={setDraftCheckText}
                onStartEdit={() => startCheckEdit(item)}
                onCommitEdit={() => commitCheckEdit(item.id)}
                onCancelEdit={() => setEditingCheckId(null)}
                onToggle={() => onToggleChecklist(item.id)}
                onDelete={() => onDeleteChecklistItem(item.id)}
              />
            ))}
          </div>
        )}

        {/* TBC Items */}
        {tbcChecklist.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-amber-800 uppercase">
              Pending Confirmation ([TBC])
            </p>
            {tbcChecklist.map((item) => (
              <ChecklistRow
                key={item.id}
                item={item}
                isEditing={editingCheckId === item.id}
                draftText={draftCheckText}
                onChangeDraft={setDraftCheckText}
                onStartEdit={() => startCheckEdit(item)}
                onCommitEdit={() => commitCheckEdit(item.id)}
                onCancelEdit={() => setEditingCheckId(null)}
                onToggle={() => onToggleChecklist(item.id)}
                onDelete={() => onDeleteChecklistItem(item.id)}
              />
            ))}
          </div>
        )}

        {/* Add New Checklist Item */}
        <form onSubmit={handleAddChecklist} className="flex gap-2 pt-2">
          <input
            type="text"
            value={newCheckText}
            onChange={(e) => setNewCheckText(e.target.value)}
            placeholder="Add a deliverable or [TBC] item..."
            className="flex-1 rounded-lg border border-stone-300 bg-[#FCFBF8] px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-300 bg-stone-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-stone-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Item
          </button>
        </form>
      </div>
    </div>
  );
}

function ChecklistRow({
  item,
  isEditing,
  draftText,
  onChangeDraft,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onToggle,
  onDelete,
}) {
  return (
    <div
      className={`group flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors ${
        item.confirmed
          ? 'border-emerald-200/80 bg-emerald-50/30'
          : 'border-amber-200/80 bg-amber-50/30'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggle}
          className="cursor-pointer text-slate-700 hover:text-slate-950"
          aria-label={item.checked ? 'Uncheck item' : 'Check item'}
        >
          {item.checked ? (
            <CheckSquare className="h-4 w-4 text-emerald-700" />
          ) : (
            <Square className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {isEditing ? (
          <input
            type="text"
            autoFocus
            value={draftText}
            onChange={(e) => onChangeDraft(e.target.value)}
            onBlur={onCommitEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onCommitEdit();
              if (e.key === 'Escape') onCancelEdit();
            }}
            className="w-full rounded border border-slate-400 bg-white px-2 py-1 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        ) : (
          <span
            onClick={onStartEdit}
            className={`cursor-pointer truncate text-xs font-medium ${
              item.checked ? 'text-slate-400 line-through' : 'text-slate-800'
            }`}
            title="Click to edit item"
          >
            {item.text}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
            item.confirmed
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-900'
          }`}
        >
          {item.confirmed ? 'CONFIRMED' : 'TBC'}
        </span>
        <button
          type="button"
          onClick={onStartEdit}
          className="cursor-pointer rounded p-1 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-stone-200/70 hover:text-slate-800"
          title="Edit checklist item"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="cursor-pointer rounded p-1 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-100 hover:text-rose-700"
          title="Delete checklist item"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

