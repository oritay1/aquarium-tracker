import React, { useState } from 'react';
import { Trash2, PlusCircle } from 'lucide-react';
import { WATER_PARAMETERS } from '../config/catalogs';
import { estimateCO2, getTodayISO } from '../utils/calculations';

export default function WaterTestsTab({ profile, onUpdate, t, lang }) {
  const params = WATER_PARAMETERS.filter((p) => p.types.includes(profile.type || 'freshwater'));
  const [date, setDate] = useState(getTodayISO());
  const [values, setValues] = useState({});
  const [notes, setNotes] = useState('');

  const co2Est = estimateCO2(values.ph, values.kh);

  const handleAdd = (e) => {
    e.preventDefault();
    const entry = { id: `wt_${Date.now()}`, date, notes: notes.trim() };
    let hasValue = false;
    params.forEach((p) => {
      if (values[p.key] !== undefined && values[p.key] !== '') {
        entry[p.key] = Number(values[p.key]);
        hasValue = true;
      }
    });
    if (!hasValue) return;
    const updated = [entry, ...(profile.waterTests || [])].sort((a, b) => b.date.localeCompare(a.date));
    onUpdate({ waterTests: updated });
    setValues({});
    setNotes('');
    setDate(getTodayISO());
  };

  const handleDelete = (id) => {
    onUpdate({ waterTests: (profile.waterTests || []).filter((x) => x.id !== id) });
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm';

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-teal-600" /> {t.addWaterTest}
          </h3>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium">{t.date}:</label>
            <input type="date" className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1 text-sm" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {params.map((p) => (
            <div key={p.key}>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                {p.label} ({lang === 'he' ? p.nameHe : p.nameEn}) {p.unit && `[${p.unit}]`}
              </label>
              <input
                type="number"
                step="any"
                className={inputCls}
                value={values[p.key] ?? ''}
                onChange={(e) => setValues({ ...values, [p.key]: e.target.value })}
              />
            </div>
          ))}
        </div>

        {co2Est !== null && (
          <div className="rounded-xl bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-800 p-3 text-sm">
            <strong>{t.co2Estimate}:</strong> {co2Est} mg/L
            {profile.isFertilized && <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">{t.activeSoilCo2Note}</p>}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <input className={inputCls} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <button type="submit" className="px-6 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 shrink-0">
            {t.save}
          </button>
        </div>
      </form>

      <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <table className="w-full text-sm text-start">
          <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="p-3 text-start">{t.date}</th>
              {params.map((p) => <th key={p.key} className="p-3 text-start">{p.label}</th>)}
              <th className="p-3 text-start">{t.notes}</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
            {(profile.waterTests || []).map((row) => (
              <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                <td className="p-3 font-medium whitespace-nowrap">{row.date}</td>
                {params.map((p) => (
                  <td key={p.key} className="p-3">{row[p.key] !== undefined ? row[p.key] : '—'}</td>
                ))}
                <td className="p-3 text-xs text-slate-500 dark:text-slate-400">{row.notes}</td>
                <td className="p-3">
                  <button onClick={() => handleDelete(row.id)} className="text-red-500 hover:text-red-700 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
