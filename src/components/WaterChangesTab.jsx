import React, { useState, useRef } from 'react';
import { Droplets } from 'lucide-react';
import { calculateTankVolumes, getTodayISO } from '../utils/calculations';
import { newId, sortByDateDesc, upsertById, removeById } from '../utils/lists';
import RowActions, { FormButtons, EditingBadge } from './RowActions';
import InfoTip from './InfoTip';

export default function WaterChangesTab({ profile, onMutate, t, lang }) {
  const [date, setDate] = useState(getTodayISO());
  const [percentage, setPercentage] = useState('30');
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState(null);
  const formRef = useRef(null);

  const netVol = Number(profile.actualVolume) || calculateTankVolumes(profile.length, profile.width, profile.height, profile.glassThickness).net;
  const estLiters = netVol > 0 ? Math.round((netVol * (Number(percentage) || 0)) / 100 * 10) / 10 : 0;
  // When editing without changing the percentage, keep the liters originally recorded
  // (the tank volume may have been edited since).
  const keepOriginalLiters = editing && Number(percentage) === Number(editing.percentage);
  const liters = keepOriginalLiters ? editing.liters : estLiters;

  const resetForm = () => {
    setNotes('');
    setDate(getTodayISO());
    setPercentage('30');
    setEditing(null);
  };

  const startEdit = (w) => {
    setDate(w.date);
    setPercentage(String(w.percentage));
    setNotes(w.notes || '');
    setEditing(w);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!percentage) return;
    const entry = {
      ...(editing || {}),
      id: editing ? editing.id : newId('wc'),
      date,
      percentage: Number(percentage),
      liters,
      notes: notes.trim(),
    };
    const ok = await onMutate('waterChanges', (list) => sortByDateDesc(upsertById(list, entry)));
    if (ok) resetForm();
  };

  const handleDelete = async (id) => {
    const ok = await onMutate('waterChanges', (list) => removeById(list, id));
    if (ok && editing?.id === id) resetForm();
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <form ref={formRef} onSubmit={handleSubmit} className={`rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border space-y-4 scroll-mt-20 ${editing ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
        <h3 className="font-bold text-base flex items-center gap-2">
          <Droplets className="w-5 h-5 text-sky-500" /> {t.addWaterChange}
          {editing && <EditingBadge t={t} />}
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
            <span className="inline-flex items-center gap-1">{t.litersChanged} <InfoTip topic="waterChangeLiters" lang={lang} t={t} />:</span> <strong className="mx-1">{liters} L</strong>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input className={inputCls} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <FormButtons editing={!!editing} onCancel={resetForm} t={t} colorCls="bg-sky-600 hover:bg-sky-700" />
        </div>
      </form>

      <div className="space-y-2">
        {(profile.waterChanges || []).map((w) => (
          <div key={w.id} className={`flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-800 p-4 border ${editing?.id === w.id ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
            <div>
              <div className="font-semibold text-sm">
                {w.date} — <span className="text-sky-600 dark:text-sky-400">{w.percentage}%</span> {w.liters > 0 && `(~${w.liters}L)`}
              </div>
              {w.notes && <div className="text-xs text-slate-500 mt-1">{w.notes}</div>}
            </div>
            <RowActions onEdit={() => startEdit(w)} onDelete={() => handleDelete(w.id)} t={t} />
          </div>
        ))}
      </div>
    </div>
  );
}
