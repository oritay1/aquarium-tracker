import React, { useState, useRef } from 'react';
import { ClipboardList } from 'lucide-react';
import { LOG_CATEGORIES } from '../config/catalogs';
import { getTodayISO, formatDate } from '../utils/calculations';
import { newId, sortByDateDesc, upsertById, removeById } from '../utils/lists';
import RowActions, { FormButtons, EditingBadge } from './RowActions';

export default function LogbookTab({ profile, onMutate, t }) {
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState('General');
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState(null);
  const formRef = useRef(null);

  const resetForm = () => {
    setNotes('');
    setDate(getTodayISO());
    setCategory('General');
    setEditing(null);
  };

  const startEdit = (m) => {
    setDate(m.date);
    setCategory(m.category || 'General');
    setNotes(m.notes || '');
    setEditing(m);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!notes.trim()) return;
    const entry = { ...(editing || {}), id: editing ? editing.id : newId('lg'), date, category, notes: notes.trim() };
    const ok = await onMutate('maintenanceLogs', (list) => sortByDateDesc(upsertById(list, entry)));
    if (ok) resetForm();
  };

  const handleDelete = async (id) => {
    const ok = await onMutate('maintenanceLogs', (list) => removeById(list, id));
    if (ok && editing?.id === id) resetForm();
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <form ref={formRef} onSubmit={handleSubmit} className={`rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border space-y-3 scroll-mt-20 ${editing ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
        <h3 className="font-bold flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-indigo-500" /> {t.logbook}
          {editing && <EditingBadge t={t} />}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {LOG_CATEGORIES.map((c) => <option key={c} value={c}>{t.logCategories[c]}</option>)}
          </select>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input className={inputCls} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} required />
          <FormButtons editing={!!editing} onCancel={resetForm} t={t} colorCls="bg-indigo-600 hover:bg-indigo-700" />
        </div>
      </form>

      <div className="space-y-2">
        {(profile.maintenanceLogs || []).map((m) => (
          <div key={m.id} className={`flex items-start justify-between gap-3 rounded-xl bg-white dark:bg-slate-800 p-4 border ${editing?.id === m.id ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
            <div>
              <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{formatDate(m.date)} • {t.logCategories[m.category] || m.category}</div>
              <div className="text-sm mt-1">{m.notes}</div>
            </div>
            <RowActions onEdit={() => startEdit(m)} onDelete={() => handleDelete(m.id)} t={t} />
          </div>
        ))}
      </div>
    </div>
  );
}
