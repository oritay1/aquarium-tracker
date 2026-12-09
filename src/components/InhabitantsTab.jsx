import React, { useState } from 'react';
import { Fish, Leaf } from 'lucide-react';
import { PLANT_PLACEMENTS, LIVESTOCK_CATEGORIES } from '../config/catalogs';
import { newId, upsertById, removeById } from '../utils/lists';
import RowActions, { FormButtons, EditingBadge } from './RowActions';

const EMPTY_PLANT = { name: '', placement: 'Midground', notes: '' };
const EMPTY_ANIMAL = { name: '', category: 'Fish', quantity: 1, notes: '' };

export default function InhabitantsTab({ profile, onMutate, t }) {
  const [plant, setPlant] = useState(EMPTY_PLANT);
  const [editingPlant, setEditingPlant] = useState(null);
  const [animal, setAnimal] = useState(EMPTY_ANIMAL);
  const [editingAnimal, setEditingAnimal] = useState(null);

  const resetPlant = () => { setPlant(EMPTY_PLANT); setEditingPlant(null); };
  const resetAnimal = () => { setAnimal(EMPTY_ANIMAL); setEditingAnimal(null); };

  const submitPlant = async (e) => {
    e.preventDefault();
    if (!plant.name.trim()) return;
    const entry = { ...(editingPlant || {}), ...plant, name: plant.name.trim(), id: editingPlant ? editingPlant.id : newId('pl') };
    // New plants are appended at the end (original behavior); edits stay in place.
    const ok = await onMutate('plants', (list) => (editingPlant ? upsertById(list, entry) : [...list, entry]));
    if (ok) resetPlant();
  };

  const submitAnimal = async (e) => {
    e.preventDefault();
    if (!animal.name.trim()) return;
    const entry = {
      ...(editingAnimal || {}),
      ...animal,
      name: animal.name.trim(),
      quantity: Number(animal.quantity) || 1,
      id: editingAnimal ? editingAnimal.id : newId('lv'),
    };
    const ok = await onMutate('livestock', (list) => (editingAnimal ? upsertById(list, entry) : [...list, entry]));
    if (ok) resetAnimal();
  };

  const deletePlant = async (id) => {
    const ok = await onMutate('plants', (list) => removeById(list, id));
    if (ok && editingPlant?.id === id) resetPlant();
  };

  const deleteAnimal = async (id) => {
    const ok = await onMutate('livestock', (list) => removeById(list, id));
    if (ok && editingAnimal?.id === id) resetAnimal();
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm';
  const rowCls = (isEditing) =>
    `flex items-center justify-between gap-3 rounded-lg p-3 text-sm ${isEditing ? 'bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-400' : 'bg-slate-50 dark:bg-slate-900/50'}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Plants */}
      <div className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <Leaf className="w-5 h-5" /> {t.plants}
          {editingPlant && <EditingBadge t={t} />}
        </h3>
        <form onSubmit={submitPlant} className="space-y-2">
          <div className="flex gap-2">
            <input className={inputCls} placeholder={t.plantName} value={plant.name} onChange={(e) => setPlant({ ...plant, name: e.target.value })} required />
            <select className={`${inputCls} max-w-[130px]`} value={plant.placement} onChange={(e) => setPlant({ ...plant, placement: e.target.value })}>
              {PLANT_PLACEMENTS.map((p) => <option key={p} value={p}>{t.placements[p]}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input className={inputCls} placeholder={t.notes} value={plant.notes} onChange={(e) => setPlant({ ...plant, notes: e.target.value })} />
            <FormButtons editing={!!editingPlant} onCancel={resetPlant} t={t} colorCls="bg-emerald-600 hover:bg-emerald-700" />
          </div>
        </form>
        <div className="space-y-2">
          {(profile.plants || []).map((p) => (
            <div key={p.id} className={rowCls(editingPlant?.id === p.id)}>
              <div>
                <span className="font-semibold">{p.name}</span>
                <span className="mx-2 text-xs text-emerald-600 dark:text-emerald-400">({t.placements[p.placement] || p.placement})</span>
                {p.notes && <div className="text-xs text-slate-500">{p.notes}</div>}
              </div>
              <RowActions
                onEdit={() => { setEditingPlant(p); setPlant({ name: p.name || '', placement: p.placement || 'Midground', notes: p.notes || '' }); }}
                onDelete={() => deletePlant(p.id)}
                t={t}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Livestock */}
      <div className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-sky-600 dark:text-sky-400">
          <Fish className="w-5 h-5" /> {t.livestock}
          {editingAnimal && <EditingBadge t={t} />}
        </h3>
        <form onSubmit={submitAnimal} className="space-y-2">
          <div className="flex gap-2">
            <input className={inputCls} placeholder={t.speciesPlaceholder} value={animal.name} onChange={(e) => setAnimal({ ...animal, name: e.target.value })} required />
            <input type="number" min="1" className={`${inputCls} max-w-[75px]`} title={t.quantity} value={animal.quantity} onChange={(e) => setAnimal({ ...animal, quantity: e.target.value })} />
            <select className={`${inputCls} max-w-[110px]`} value={animal.category} onChange={(e) => setAnimal({ ...animal, category: e.target.value })}>
              {LIVESTOCK_CATEGORIES.map((c) => <option key={c} value={c}>{t.livestockCategories[c]}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input className={inputCls} placeholder={t.notes} value={animal.notes} onChange={(e) => setAnimal({ ...animal, notes: e.target.value })} />
            <FormButtons editing={!!editingAnimal} onCancel={resetAnimal} t={t} colorCls="bg-sky-600 hover:bg-sky-700" />
          </div>
        </form>
        <div className="space-y-2">
          {(profile.livestock || []).map((f) => (
            <div key={f.id} className={rowCls(editingAnimal?.id === f.id)}>
              <div>
                <span className="font-semibold">{f.name}</span>
                <span className="mx-2 px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-xs font-bold">×{f.quantity}</span>
                <span className="text-xs text-slate-500">{t.livestockCategories[f.category] || f.category}</span>
                {f.notes && <div className="text-xs text-slate-500">{f.notes}</div>}
              </div>
              <RowActions
                onEdit={() => { setEditingAnimal(f); setAnimal({ name: f.name || '', category: f.category || 'Fish', quantity: f.quantity || 1, notes: f.notes || '' }); }}
                onDelete={() => deleteAnimal(f.id)}
                t={t}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
