import React, { useState } from 'react';
import { Sun, Trash2, Plus } from 'lucide-react';
import { LIGHT_SPECTRUM_TYPES, MOUNTING_TYPES, IP_RATINGS } from '../config/catalogs';
import { calculateLightingMetrics, calculatePhotoperiodHours } from '../utils/calculations';

export default function LightingTab({ profile, onUpdate, t, lang }) {
  const [form, setForm] = useState({
    name: '',
    quantity: 1,
    watts: '',
    lumens: '',
    dimming: 100,
    spectrum: 'rgb_uva',
    kelvin: '',
    hasUva: false,
    mounting: 'submersible',
    heightAboveWater: '',
    ipRating: 'IP68',
    startTime: '14:00',
    endTime: '20:00',
    lifespanHours: '',
  });

  const metrics = calculateLightingMetrics(profile);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const newLight = { ...form, id: `lt_${Date.now()}`, active: true };
    onUpdate({ lights: [...(profile.lights || []), newLight] });
    setForm({ ...form, name: '', watts: '', lumens: '', kelvin: '', lifespanHours: '' });
  };

  const handleDelete = (id) => {
    onUpdate({ lights: (profile.lights || []).filter((l) => l.id !== id) });
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm';

  return (
    <div className="space-y-6">
      {/* PAR & Lighting Metrics Summary */}
      <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-slate-800 dark:to-slate-800/80 p-5 border border-amber-200 dark:border-slate-700">
        <h3 className="font-bold text-base flex items-center gap-2 mb-3">
          <Sun className="w-5 h-5 text-amber-500" /> {t.lighting}
        </h3>
        {metrics.valid ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 p-3">
                <div className="text-xs text-slate-500">{t.estimatedPar}</div>
                <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{metrics.ppfdSubstrate}</div>
                <div className="text-xs uppercase font-semibold text-slate-600 dark:text-slate-300">{metrics.level} (µmol/m²/s)</div>
              </div>
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 p-3">
                <div className="text-xs text-slate-500">{t.dliLabel}</div>
                <div className="text-2xl font-bold">{metrics.dli}</div>
                <div className="text-xs text-slate-500">mol/m²/day ({metrics.avgHours}h)</div>
              </div>
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 p-3">
                <div className="text-xs text-slate-500">{t.lumensPerLiter}</div>
                <div className="text-2xl font-bold">{metrics.lumensPerLiter}</div>
                <div className="text-xs text-slate-500">{metrics.totalLumens} lm total</div>
              </div>
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 p-3">
                <div className="text-xs text-slate-500">Total Power</div>
                <div className="text-2xl font-bold">{metrics.totalWatts} W</div>
                <div className="text-xs text-slate-500">Surface PAR: ~{metrics.ppfdSurface}</div>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">{t.parDisclaimer}</p>
          </>
        ) : (
          <p className="text-sm text-amber-800 dark:text-amber-300">{t.parInsufficientData}</p>
        )}
      </div>

      {/* Add Light Form */}
      <form onSubmit={handleAdd} className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
        <h4 className="font-semibold text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> {lang === 'he' ? 'הוספת גוף תאורה' : 'Add Light Fixture'}</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className={inputCls} placeholder={lang === 'he' ? 'שם / דגם (למשל Week Aqua T8-1000Pro)' : 'Model Name'} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input type="number" min="1" className={inputCls} placeholder={lang === 'he' ? 'כמות יחידות' : 'Quantity'} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <input type="number" step="0.1" className={inputCls} placeholder="Watts (W)" value={form.watts} onChange={(e) => setForm({ ...form, watts: e.target.value })} />
          <input type="number" className={inputCls} placeholder="Lumens (lm)" value={form.lumens} onChange={(e) => setForm({ ...form, lumens: e.target.value })} />
          <input type="number" min="0" max="100" className={inputCls} placeholder="Dimming (%)" value={form.dimming} onChange={(e) => setForm({ ...form, dimming: e.target.value })} />
          <input type="number" className={inputCls} placeholder="Kelvin (e.g. 6700)" value={form.kelvin} onChange={(e) => setForm({ ...form, kelvin: e.target.value })} />
          <select className={inputCls} value={form.spectrum} onChange={(e) => setForm({ ...form, spectrum: e.target.value })}>
            {LIGHT_SPECTRUM_TYPES.map((s) => <option key={s.id} value={s.id}>{lang === 'he' ? s.labelHe : s.labelEn}</option>)}
          </select>
          <select className={inputCls} value={form.mounting} onChange={(e) => setForm({ ...form, mounting: e.target.value })}>
            {MOUNTING_TYPES.map((m) => <option key={m.id} value={m.id}>{lang === 'he' ? m.labelHe : m.labelEn}</option>)}
          </select>
          <select className={inputCls} value={form.ipRating} onChange={(e) => setForm({ ...form, ipRating: e.target.value })}>
            {IP_RATINGS.map((ip) => <option key={ip} value={ip}>{ip}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <input type="time" className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            <span>-</span>
            <input type="time" className={inputCls} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </div>
          <input type="number" className={inputCls} placeholder={lang === 'he' ? 'אורך חיים (שעות)' : 'Lifespan (hrs)'} value={form.lifespanHours} onChange={(e) => setForm({ ...form, lifespanHours: e.target.value })} />
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={form.hasUva} onChange={(e) => setForm({ ...form, hasUva: e.target.checked })} />
            <span>UVA (e.g. 395nm)</span>
          </label>
        </div>
        <button type="submit" className="px-5 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700">
          {t.add}
        </button>
      </form>

      {/* Lights List */}
      <div className="space-y-3">
        {(profile.lights || []).map((l) => (
          <div key={l.id} className="flex items-start justify-between rounded-xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
            <div className="space-y-1">
              <div className="font-bold text-sm">
                {l.name} {Number(l.quantity) > 1 && <span className="text-amber-600">×{l.quantity}</span>}
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                {l.watts && <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">{l.watts}W</span>}
                {l.lumens && <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">{l.lumens} lm</span>}
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">{l.dimming ?? 100}%</span>
                {l.kelvin && <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">{l.kelvin}K</span>}
                {l.hasUva && <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300">UVA</span>}
                {l.ipRating && <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300">{l.ipRating}</span>}
                {l.startTime && l.endTime && (
                  <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                    {l.startTime}–{l.endTime} ({calculatePhotoperiodHours(l.startTime, l.endTime)}h)
                  </span>
                )}
              </div>
            </div>
            <button onClick={() => handleDelete(l.id)} className="text-red-500 hover:text-red-700 p-1">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
