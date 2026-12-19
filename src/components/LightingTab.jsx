import React, { useState, useRef } from 'react';
import { Sun, Plus, Power } from 'lucide-react';
import { LIGHT_SPECTRUM_TYPES, MOUNTING_TYPES, IP_RATINGS } from '../config/catalogs';
import { calculateLightingMetrics, calculatePhotoperiodHours } from '../utils/calculations';
import { newId, upsertById, removeById } from '../utils/lists';
import RowActions, { FormButtons, EditingBadge } from './RowActions';
import InfoTip from './InfoTip';
import Tooltip from './Tooltip';
import AddToProductsButton from './AddToProductsButton';
import { productFromLight } from '../utils/products';

const EMPTY_LIGHT = {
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
};

export default function LightingTab({ profile, onMutate, t, lang }) {
  const [form, setForm] = useState(EMPTY_LIGHT);
  const [editing, setEditing] = useState(null);
  const formRef = useRef(null);

  const metrics = calculateLightingMetrics(profile);

  // Keep spectrum/mounting/IP/schedule from the last entry when adding several similar fixtures,
  // but reset fixture-specific values (UVA flag, quantity, dimming) so they don't leak into the next light.
  const resetForm = () => {
    if (editing) setForm(EMPTY_LIGHT);
    else setForm((f) => ({ ...f, name: '', quantity: 1, watts: '', lumens: '', dimming: 100, kelvin: '', hasUva: false, heightAboveWater: '', lifespanHours: '' }));
    setEditing(null);
  };

  const startEdit = (light) => {
    const values = {};
    for (const key of Object.keys(EMPTY_LIGHT)) values[key] = light[key] ?? EMPTY_LIGHT[key];
    setForm(values);
    setEditing(light);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const entry = editing
      ? { ...editing, ...form, name: form.name.trim() }
      : { ...form, name: form.name.trim(), id: newId('lt'), active: true };
    // New lights are appended at the end (original behavior); edits stay in place.
    const ok = await onMutate('lights', (list) => (editing ? upsertById(list, entry) : [...list, entry]));
    if (ok) resetForm();
  };

  const handleDelete = async (id) => {
    const ok = await onMutate('lights', (list) => removeById(list, id));
    if (ok && editing?.id === id) resetForm();
  };

  // Lights without an explicit `active` field are treated as on (matches calculateLightingMetrics).
  const toggleActive = (id) =>
    onMutate('lights', (list) => list.map((l) => (l.id === id ? { ...l, active: l.active === false } : l)));

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm';
  const labelCls = 'block text-xs text-slate-600 dark:text-slate-300 mb-1';
  const chipCls = 'px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700';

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
                <div className="text-xs text-slate-500 flex items-center gap-1">{t.estimatedPar} <InfoTip topic="par" lang={lang} t={t} /></div>
                <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{metrics.ppfdSubstrate}</div>
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.lightLevels[metrics.level] || metrics.level} <span dir="ltr">(µmol/m²/s)</span>
                </div>
              </div>
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 p-3">
                <div className="text-xs text-slate-500 flex items-center gap-1">{t.dliLabel} <InfoTip topic="dli" lang={lang} t={t} /></div>
                <div className="text-2xl font-bold">{metrics.dli}</div>
                <div className="text-xs text-slate-500"><span dir="ltr">mol/m²/day</span> ({metrics.avgHours}h)</div>
              </div>
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 p-3">
                <div className="text-xs text-slate-500 flex items-center gap-1">{t.lumensPerLiter} <InfoTip topic="lumensPerLiter" lang={lang} t={t} /></div>
                <div className="text-2xl font-bold">{metrics.lumensPerLiter}</div>
                <div className="text-xs text-slate-500">{metrics.totalLumens} {t.lumensTotal}</div>
              </div>
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 p-3">
                <div className="text-xs text-slate-500 flex items-center gap-1">{t.totalPower} <InfoTip topic="totalPower" lang={lang} t={t} /></div>
                <div className="text-2xl font-bold">{metrics.totalWatts} W</div>
                <div className="text-xs text-slate-500 flex items-center gap-1">{t.surfacePar}: ~{metrics.ppfdSurface} <InfoTip topic="surfacePar" lang={lang} t={t} /></div>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">{t.parDisclaimer}</p>
          </>
        ) : (
          <p className="text-sm text-amber-800 dark:text-amber-300">{t.parInsufficientData}</p>
        )}
      </div>

      {/* Add / Edit Light Form */}
      <form ref={formRef} onSubmit={handleSubmit} className={`rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border space-y-4 scroll-mt-20 ${editing ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
        <h4 className="font-semibold text-sm flex items-center gap-1">
          <Plus className="w-4 h-4" /> {editing ? t.editLight : t.addLight}
          {editing && <EditingBadge t={t} />}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>{t.lightName} *</label>
            <input className={inputCls} placeholder={t.lightNamePlaceholder} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>{t.quantity}</label>
            <input type="number" min="1" className={inputCls} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{t.watts}</label>
            <input type="number" step="0.1" className={inputCls} value={form.watts} onChange={(e) => setForm({ ...form, watts: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{t.lumens}</label>
            <input type="number" className={inputCls} value={form.lumens} onChange={(e) => setForm({ ...form, lumens: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{t.dimming}</label>
            <input type="number" min="0" max="100" className={inputCls} value={form.dimming} onChange={(e) => setForm({ ...form, dimming: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{t.kelvin}</label>
            <input type="number" className={inputCls} placeholder="6700" value={form.kelvin} onChange={(e) => setForm({ ...form, kelvin: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{t.spectrum}</label>
            <select className={inputCls} value={form.spectrum} onChange={(e) => setForm({ ...form, spectrum: e.target.value })}>
              {LIGHT_SPECTRUM_TYPES.map((s) => <option key={s.id} value={s.id}>{lang === 'he' ? s.labelHe : s.labelEn}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.mounting}</label>
            <select className={inputCls} value={form.mounting} onChange={(e) => setForm({ ...form, mounting: e.target.value })}>
              {MOUNTING_TYPES.map((m) => <option key={m.id} value={m.id}>{lang === 'he' ? m.labelHe : m.labelEn}</option>)}
            </select>
          </div>
          {form.mounting === 'mounted' && (
            <div>
              <label className={labelCls}>{t.heightAboveWater}</label>
              <input type="number" min="0" step="0.5" className={inputCls} value={form.heightAboveWater} onChange={(e) => setForm({ ...form, heightAboveWater: e.target.value })} />
            </div>
          )}
          <div>
            <label className={labelCls}>{t.ipRating}</label>
            <select className={inputCls} value={form.ipRating} onChange={(e) => setForm({ ...form, ipRating: e.target.value })}>
              {IP_RATINGS.map((ip) => <option key={ip} value={ip}>{ip}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.photoperiodLabel}</label>
            <div className="flex items-center gap-2">
              <input type="time" className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              <span>-</span>
              <input type="time" className={inputCls} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={labelCls}>{t.lifespan}</label>
            <input type="number" className={inputCls} value={form.lifespanHours} onChange={(e) => setForm({ ...form, lifespanHours: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer sm:pt-5">
            <input type="checkbox" checked={!!form.hasUva} onChange={(e) => setForm({ ...form, hasUva: e.target.checked })} />
            <span>{t.uva}</span>
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <FormButtons editing={!!editing} onCancel={resetForm} t={t} colorCls="bg-amber-600 hover:bg-amber-700" />
        </div>
      </form>

      {/* Lights List */}
      <div className="space-y-3">
        {(profile.lights || []).length > 0 && (
          <div className="flex items-center gap-1 text-xs text-slate-500">{t.addToProductsHint}<InfoTip topic="addToProducts" lang={lang} t={t} /></div>
        )}
        {(profile.lights || []).map((l) => {
          const isActive = l.active !== false;
          return (
            <div
              key={l.id}
              className={`flex items-start justify-between gap-3 rounded-xl bg-white dark:bg-slate-800 p-4 border ${
                editing?.id === l.id ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'
              } ${isActive ? '' : 'opacity-60'}`}
            >
              <div className="space-y-1">
                <div className="font-bold text-sm flex items-center gap-2">
                  <span>{l.name} {Number(l.quantity) > 1 && <span className="text-amber-600">×{l.quantity}</span>}</span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isActive ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                    {isActive ? t.lightActive : t.lightInactive}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                  {l.watts && <span className={chipCls}>{l.watts}W</span>}
                  {l.lumens && <span className={chipCls}>{l.lumens} lm</span>}
                  <span className={chipCls}>{l.dimming ?? 100}%</span>
                  {l.kelvin && <span className={chipCls}>{l.kelvin}K</span>}
                  {l.hasUva && <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300">UVA</span>}
                  {l.ipRating && <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300">{l.ipRating}</span>}
                  {l.startTime && l.endTime && (
                    <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                      {l.startTime}–{l.endTime} ({calculatePhotoperiodHours(l.startTime, l.endTime)}h)
                    </span>
                  )}
                </div>
              </div>
              <RowActions onEdit={() => startEdit(l)} onDelete={() => handleDelete(l.id)} t={t}>
                <AddToProductsButton products={profile.products} type="light" id={l.id} build={() => productFromLight(l, t)} onMutate={onMutate} t={t} />
                <Tooltip label={isActive ? t.turnOff : t.turnOn}>
                  <button
                    type="button"
                    onClick={() => toggleActive(l.id)}
                    className={`p-1 ${isActive ? 'text-emerald-600 hover:text-emerald-800 dark:text-emerald-400' : 'text-slate-400 hover:text-slate-600'}`}
                    aria-label={isActive ? t.turnOff : t.turnOn}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </Tooltip>
              </RowActions>
            </div>
          );
        })}
      </div>
    </div>
  );
}
