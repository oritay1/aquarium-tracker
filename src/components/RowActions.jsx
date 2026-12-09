import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import Tooltip from './Tooltip';

// Edit / delete icon buttons shown on each history entry.
export default function RowActions({ onEdit, onDelete, t, children }) {
  return (
    <div className="flex items-center gap-1 shrink-0">
      {children}
      <Tooltip label={t.tipEdit}>
        <button type="button" onClick={onEdit} className="text-slate-500 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400 p-1" aria-label={t.edit}>
          <Pencil className="w-4 h-4" />
        </button>
      </Tooltip>
      <Tooltip label={t.tipDelete}>
        <button type="button" onClick={onDelete} className="text-red-500 hover:text-red-700 p-1" aria-label={t.deleteItem}>
          <Trash2 className="w-4 h-4" />
        </button>
      </Tooltip>
    </div>
  );
}

// Submit + "cancel edit" buttons for forms that double as add/edit forms.
export function FormButtons({ editing, onCancel, t, colorCls, addLabel, busy = false }) {
  return (
    <>
      <button type="submit" disabled={busy} className={`px-5 py-2 rounded-lg text-white text-sm font-medium shrink-0 disabled:opacity-60 ${colorCls}`}>
        {busy ? t.saving : editing ? t.update : addLabel || t.add}
      </button>
      {editing && (
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm shrink-0 hover:bg-slate-100 dark:hover:bg-slate-700">
          {t.cancelEdit}
        </button>
      )}
    </>
  );
}

// Small banner shown at the top of a form while it is editing an existing entry.
export function EditingBadge({ t }) {
  return (
    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
      {t.editingEntry}
    </span>
  );
}
