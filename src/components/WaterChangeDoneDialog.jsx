import React, { useState } from 'react';
import { Droplets, X } from 'lucide-react';
import { estimateWaterChangeLiters, getTodayISO } from '../utils/calculations';
import { buildTaskCompletion } from '../utils/schedule';
import InfoTip from './InfoTip';
import Tooltip from './Tooltip';

// Asked when a "Water Change" task is marked done: records the actual change (date, %, notes)
// in `waterChanges` and reschedules the task in one transaction. Mounted only while open.
export default function WaterChangeDoneDialog({ task, profile, onMutateMany, onClose, t, lang }) {
  const today = getTodayISO();
  const lastPct = profile.waterChanges?.[0]?.percentage;
  const [date, setDate] = useState(today);
  const [percentage, setPercentage] = useState(String(lastPct || 30));
  const [notes, setNotes] = useState(task.notes || '');
  const [saving, setSaving] = useState(false);
  const liters = estimateWaterChangeLiters(profile, percentage);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!(Number(percentage) > 0) || saving) return;
    setSaving(true);
    const ok = await onMutateMany(
      buildTaskCompletion(task, true, { doneDate: date, waterChange: { percentage, liters, notes } })
    );
    if (ok) onClose();
    else setSaving(false);
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 text-start"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Droplets className="w-5 h-5 text-sky-500" /> {t.completeWaterChangeTitle}
          </h2>
          <Tooltip label={t.cancel}>
            <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={t.cancel}>
              <X className="w-5 h-5" />
            </button>
          </Tooltip>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t.completeWaterChangeHint}</p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs mb-1">{t.date}</label>
            <input type="date" max={today} className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs mb-1">{t.percentChanged}</label>
            <input type="number" min="1" max="100" className={inputCls} value={percentage} onChange={(e) => setPercentage(e.target.value)} required autoFocus />
          </div>
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1">
          {t.litersChanged} <InfoTip topic="waterChangeLiters" lang={lang} t={t} />: <strong className="mx-1">{liters} L</strong>
        </div>
        <input className={inputCls} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
            {t.cancel}
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-60">
            {saving ? t.saving : t.saveAndComplete}
          </button>
        </div>
      </form>
    </div>
  );
}
