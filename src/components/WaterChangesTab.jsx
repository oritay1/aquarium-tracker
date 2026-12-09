import React, { useState } from 'react';
import { Droplets, Trash2 } from 'lucide-react';
import { calculateTankVolumes, getTodayISO } from '../utils/calculations';

export default function WaterChangesTab({ profile, onUpdate, t }) {
  const [date, setDate] = useState(getTodayISO());
  const [percentage, setPercentage] = useState('30');
  const [notes, setNotes] = useState('');

  const netVol = Number(profile.actualVolume) || calculateTankVolumes(profile.length, profile.width, profile.height, profile.glassThickness).net;
  const estLiters = netVol > 0 ? Math.round((netVol * (Number(percentage) || 0)) / 100 * 10) / 10 : 0;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!percentage) return;
    const entry = {
      id: `wc_${Date.now()}`,
      date,
      percentage: Number(percentage),
      liters: estLiters,
      notes: notes.trim(),
    };
    const updated = [entry, ...(profile.waterChanges || [])].sort((a, b) => b.date.localeCompare(a.date));
    onUpdate({ waterChanges: updated });
    setNotes('');
    setDate(getTodayISO());
  };

  const handleDelete = (id) => {
    onUpdate({ waterChanges: (profile.waterChanges || []).filter((x) => x.id !== id) });
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2">
          <Droplets className="w-5 h-5 text-sky-500" /> {t.addWaterChange}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs mb-1">{t.date}</label>
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs mb-1">{t.percentChanged}</label>
            <input type="number" min="1" max="100" className={inputCls} value={percentage} onChange={(e) => setPercentage(e.target.value)} required />
          </div>
          <div className="flex items-end pb-2 text-sm text-slate-600 dark:text-slate-300">
            {t.litersChanged}: <strong className="mx-1">{estLiters} L</strong>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input className={inputCls} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <button type="submit" className="px-6 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 shrink-0">
            {t.add}
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {(profile.waterChanges || []).map((w) => (
          <div key={w.id} className="flex items-center justify-between rounded-xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
            <div>
              <div className="font-semibold text-sm">
                {w.date} — <span className="text-sky-600 dark:text-sky-400">{w.percentage}%</span> {w.liters > 0 && `(~${w.liters}L)`}
              </div>
              {w.notes && <div className="text-xs text-slate-500 mt-1">{w.notes}</div>}
            </div>
            <button onClick={() => handleDelete(w.id)} className="text-red-500 hover:text-red-700 p-1">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
