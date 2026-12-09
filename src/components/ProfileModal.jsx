import React, { useState } from 'react';
import { X } from 'lucide-react';
import { BASE_SUBSTRATES, MAIN_SUBSTRATES } from '../config/catalogs';
import { pickProfileFields } from '../services/firebase';
import { calculateTankVolumes, hashPassword, getTodayISO } from '../utils/calculations';
import InfoTip from './InfoTip';
import Tooltip from './Tooltip';

const EMPTY_PROFILE = {
  name: '',
  type: 'freshwater',
  techLevel: 'lowTech',
  setupDate: '',
  length: '',
  width: '',
  height: '',
  glassThickness: '8',
  actualVolume: '',
  baseSubstrate: 'None',
  baseSubstrateCustom: '',
  baseSubstrateAmount: '',
  mainSubstrate: 'ADA Aqua Soil Amazonia Ver.2',
  mainSubstrateCustom: '',
  mainSubstrateAmount: '',
  isFertilized: true,
  filterModel: '',
  waterSource: '',
};

// Mounted only while open (see App.jsx), so initial state is derived once from initialData.
export default function ProfileModal({ onClose, onSave, initialData, t, lang }) {
  const [form, setForm] = useState(() => {
    if (initialData) {
      // Copy only editable settings; never carry history arrays, id or the stored hash into the form.
      const { deletePasswordHash: _hash, ...settings } = pickProfileFields(initialData);
      return { ...EMPTY_PROFILE, ...settings, deletePassword: '' };
    }
    return { ...EMPTY_PROFILE, setupDate: getTodayISO(), deletePassword: '' };
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const vols = calculateTankVolumes(form.length, form.width, form.height, form.glassThickness);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError(t.nameRequired);
    if (!initialData && !form.deletePassword.trim()) return setError(t.passwordRequired);

    const { deletePassword, ...settings } = form;
    const payload = { ...settings };
    // Only send a hash when a new password was typed; otherwise the stored hash is left untouched.
    if (deletePassword.trim()) {
      payload.deletePasswordHash = await hashPassword(deletePassword.trim());
    }
    if (!payload.actualVolume && vols.net > 0) {
      payload.actualVolume = Math.round(vols.net * 0.85);
    }

    setSaving(true);
    setError('');
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      console.error('Failed to save profile:', err);
      setError(t.saveError);
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3 mb-4">
          <h2 className="text-xl font-bold">{initialData ? t.editProfile : t.newProfile}</h2>
          <Tooltip label={t.tipCloseNoSave}>
            <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={t.cancel}>
              <X className="w-5 h-5" />
            </button>
          </Tooltip>
        </div>

        {error && <div className="mb-4 rounded-lg bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 p-3 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">{t.tankName} *</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t.setupDate}</label>
              <input type="date" className={inputCls} value={form.setupDate} onChange={(e) => setForm({ ...form, setupDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t.tankType}</label>
              <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="freshwater">{t.freshwater}</option>
                <option value="saltwater">{t.saltwater}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t.techLevel}</label>
              <select className={inputCls} value={form.techLevel} onChange={(e) => setForm({ ...form, techLevel: e.target.value })}>
                <option value="lowTech">{t.lowTech}</option>
                <option value="highTech">{t.highTech}</option>
              </select>
            </div>
          </div>

          {/* Dimensions */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3">
            <h3 className="text-sm font-semibold">{t.dimensions}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs mb-1">{t.length}</label>
                <input type="number" step="0.1" className={inputCls} value={form.length} onChange={(e) => setForm({ ...form, length: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs mb-1">{t.width}</label>
                <input type="number" step="0.1" className={inputCls} value={form.width} onChange={(e) => setForm({ ...form, width: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs mb-1">{t.height}</label>
                <input type="number" step="0.1" className={inputCls} value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs mb-1">{t.glassThickness}</label>
                <input type="number" step="0.5" className={inputCls} value={form.glassThickness} onChange={(e) => setForm({ ...form, glassThickness: e.target.value })} />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300 pt-1">
              <span className="inline-flex items-center gap-1">{t.grossVolume} <InfoTip topic="grossVolume" lang={lang} t={t} />: <strong>{vols.gross} L</strong></span>
              <span className="inline-flex items-center gap-1">{t.netVolume} <InfoTip topic="netVolume" lang={lang} t={t} />: <strong>{vols.net} L</strong></span>
            </div>
            <div>
              <label className="flex items-center gap-1 text-xs mb-1">{t.actualVolume} <InfoTip topic="actualVolume" lang={lang} t={t} /></label>
              <input type="number" step="0.5" placeholder={vols.net ? `${Math.round(vols.net * 0.85)}` : ''} className={inputCls} value={form.actualVolume} onChange={(e) => setForm({ ...form, actualVolume: e.target.value })} />
            </div>
          </div>

          {/* Substrates */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3">
            <h3 className="text-sm font-semibold">{t.substrate}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs mb-1">{t.baseSubstrate}</label>
                <select className={inputCls} value={form.baseSubstrate} onChange={(e) => setForm({ ...form, baseSubstrate: e.target.value })}>
                  {BASE_SUBSTRATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {form.baseSubstrate === 'Custom / Other' && (
                  <input className={`${inputCls} mt-2`} placeholder="..." value={form.baseSubstrateCustom} onChange={(e) => setForm({ ...form, baseSubstrateCustom: e.target.value })} />
                )}
              </div>
              <div>
                <label className="block text-xs mb-1">{t.amount}</label>
                <input className={inputCls} placeholder="e.g. 2L" value={form.baseSubstrateAmount} onChange={(e) => setForm({ ...form, baseSubstrateAmount: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs mb-1">{t.mainSubstrate}</label>
                <select className={inputCls} value={form.mainSubstrate} onChange={(e) => setForm({ ...form, mainSubstrate: e.target.value })}>
                  {MAIN_SUBSTRATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {form.mainSubstrate === 'Custom / Other' && (
                  <input className={`${inputCls} mt-2`} placeholder="..." value={form.mainSubstrateCustom} onChange={(e) => setForm({ ...form, mainSubstrateCustom: e.target.value })} />
                )}
              </div>
              <div>
                <label className="block text-xs mb-1">{t.amount}</label>
                <input className={inputCls} placeholder="e.g. 18L" value={form.mainSubstrateAmount} onChange={(e) => setForm({ ...form, mainSubstrateAmount: e.target.value })} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
              <input type="checkbox" checked={form.isFertilized} onChange={(e) => setForm({ ...form, isFertilized: e.target.checked })} className="rounded text-teal-600" />
              <span>{form.isFertilized ? t.fertilized : t.inert}</span>
            </label>
          </div>

          {/* Equipment & Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">{t.filterModel}</label>
              <input className={inputCls} value={form.filterModel} onChange={(e) => setForm({ ...form, filterModel: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t.waterSource}</label>
              <input className={inputCls} placeholder={t.waterSourcePlaceholder} value={form.waterSource} onChange={(e) => setForm({ ...form, waterSource: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              {t.deletePassword} {!initialData && '*'}
            </label>
            <input
              type="password"
              className={inputCls}
              placeholder={initialData ? t.keepPasswordHint : ''}
              value={form.deletePassword}
              onChange={(e) => setForm({ ...form, deletePassword: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
              {t.cancel}
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-60">
              {saving ? t.saving : t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
