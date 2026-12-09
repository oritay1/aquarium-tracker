import React, { useState, useRef } from 'react';
import { PlusCircle } from 'lucide-react';
import { WATER_PARAMETERS } from '../config/catalogs';
import { estimateCO2, getTodayISO, getParamStatus, formatDate } from '../utils/calculations';
import { newId, sortByDateDesc, upsertById, removeById } from '../utils/lists';
import RowActions, { FormButtons, EditingBadge } from './RowActions';
import InfoTip from './InfoTip';

const STATUS_TEXT_CLS = {
  warn: 'text-amber-600 dark:text-amber-400 font-semibold',
  danger: 'text-red-600 dark:text-red-400 font-bold',
};

export default function WaterTestsTab({ profile, onMutate, t, lang }) {
  const tankType = profile.type || 'freshwater';
  const params = WATER_PARAMETERS.filter((p) => p.types.includes(tankType));
  const [date, setDate] = useState(getTodayISO());
  const [values, setValues] = useState({});
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState(null); // the original entry being edited, or null
  const formRef = useRef(null);

  const co2Est = estimateCO2(values.ph, values.kh);

  const resetForm = () => {
    setValues({});
    setNotes('');
    setDate(getTodayISO());
    setEditing(null);
  };

  const startEdit = (row) => {
    const v = {};
    params.forEach((p) => {
      if (row[p.key] !== undefined) v[p.key] = String(row[p.key]);
    });
    setValues(v);
    setDate(row.date);
    setNotes(row.notes || '');
    setEditing(row);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // When editing, start from the original entry so values of parameters not shown
    // for the current tank type (e.g. after a type change) are preserved.
    const entry = editing ? { ...editing, date, notes: notes.trim() } : { id: newId('wt'), date, notes: notes.trim() };
    let hasValue = false;
    params.forEach((p) => {
      if (values[p.key] !== undefined && values[p.key] !== '') {
        entry[p.key] = Number(values[p.key]);
        hasValue = true;
      } else {
        delete entry[p.key];
      }
    });
    if (!hasValue) return;
    const ok = await onMutate('waterTests', (list) => sortByDateDesc(upsertById(list, entry)));
    if (ok) resetForm();
  };

  const handleDelete = async (id) => {
    const ok = await onMutate('waterTests', (list) => removeById(list, id));
    if (ok && editing?.id === id) resetForm();
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm';

  return (
    <div className="space-y-6">
      <form ref={formRef} onSubmit={handleSubmit} className={`rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border space-y-4 scroll-mt-20 ${editing ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-teal-600" /> {t.addWaterTest}
            {editing && <EditingBadge t={t} />}
          </h3>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium">{t.date}:</label>
            <input type="date" className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1 text-sm" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {params.map((p) => (
            <div key={p.key}>
              <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 mb-1">
                <label htmlFor={`wt-${p.key}`}>{p.label} ({lang === 'he' ? p.nameHe : p.nameEn}) {p.unit && `[${p.unit}]`}</label>
                <InfoTip param={p.key} tankType={tankType} lang={lang} t={t} />
              </div>
              <input
                id={`wt-${p.key}`}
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
            <strong className="inline-flex items-center gap-1">{t.co2Estimate} <InfoTip topic="co2Estimate" lang={lang} t={t} />:</strong> {co2Est} mg/L
            {profile.isFertilized && <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">{t.activeSoilCo2Note}</p>}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <input className={inputCls} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <FormButtons editing={!!editing} onCancel={resetForm} t={t} addLabel={t.save} colorCls="bg-teal-600 hover:bg-teal-700" />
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
              <tr key={row.id} className={editing?.id === row.id ? 'bg-amber-50 dark:bg-amber-900/20' : 'hover:bg-slate-50 dark:hover:bg-slate-700/40'}>
                <td className="p-3 font-medium whitespace-nowrap">{formatDate(row.date)}</td>
                {params.map((p) => (
                  <td key={p.key} className={`p-3 ${STATUS_TEXT_CLS[getParamStatus(p, row[p.key], tankType)] || ''}`}>
                    {row[p.key] !== undefined ? row[p.key] : '—'}
                  </td>
                ))}
                <td className="p-3 text-xs text-slate-500 dark:text-slate-400">{row.notes}</td>
                <td className="p-3">
                  <RowActions onEdit={() => startEdit(row)} onDelete={() => handleDelete(row.id)} t={t} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
