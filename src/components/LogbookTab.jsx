import React, { useState } from 'react';
import { ClipboardList, Trash2 } from 'lucide-react';
import { getTodayISO } from '../utils/calculations';

export default function LogbookTab({ profile, onUpdate, t, lang }) {
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState('General');
  const [notes, setNotes] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!notes.trim()) return;
    const entry = { id: `lg_${Date.now()}`, date, category, notes: notes.trim() };
    const updated = [entry, ...(profile.maintenanceLogs || [])].sort((a, b) => b.date.localeCompare(a.date));
    onUpdate({ maintenanceLogs: updated });
    setNotes('');
    setDate(getTodayISO());
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-3">
        <h3 className="font-bold flex items-center gap-2"><ClipboardList className="w-5 h-5 text-indigo-500" /> {t.logbook}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="General">{lang === 'he' ? 'כללי' : 'General'}</option>
            <option value="Trimming">{lang === 'he' ? 'גיזום צמחייה' : 'Trimming'}</option>
            <option value="Filter">{lang === 'he' ? 'ניקוי פילטר' : 'Filter Cleaning'}</option>
            <option value="Dosing">{lang === 'he' ? 'דישון / תוספים' : 'Dosing / Fertilizers'}</option>
            <option value="Algae">{lang === 'he' ? 'אצות / טיפול' : 'Algae / Treatment'}</option>
          </select>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input className={inputCls} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} required />
          <button type="submit" className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 shrink-0">{t.add}</button>
        </div>
      </form>

      <div className="space-y-2">
        {(profile.maintenanceLogs || []).map((m) => (
          <div key={m.id} className="flex items-start justify-between rounded-xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
            <div>
              <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{m.date} • {m.category}</div>
              <div className="text-sm mt-1">{m.notes}</div>
            </div>
            <button onClick={() => onUpdate({ maintenanceLogs: profile.maintenanceLogs.filter((x) => x.id !== m.id) })} className="text-red-500 p-1">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
