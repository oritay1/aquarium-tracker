import React, { useState } from 'react';
import { Fish, Leaf } from 'lucide-react';
import { PLANT_PLACEMENTS, LIVESTOCK_CATEGORIES } from '../config/catalogs';
import { newId, upsertById, removeById } from '../utils/lists';
import RowActions, { FormButtons, EditingBadge } from './RowActions';
import { PhotoPicker, PhotoThumb } from './Photo';
import { commitPhotoDraft, withPhotoId } from '../utils/photos';
import { deletePhoto } from '../services/firebase';
import AddToProductsButton from './AddToProductsButton';
import InfoTip from './InfoTip';
import { productFromPlant, productFromLivestock } from '../utils/products';

const EMPTY_PLANT = { name: '', placement: 'Midground', notes: '' };
const EMPTY_ANIMAL = { name: '', category: 'Fish', quantity: 1, notes: '' };

export default function InhabitantsTab({ profile, onMutate, t, lang }) {
  const [plant, setPlant] = useState(EMPTY_PLANT);
  const [editingPlant, setEditingPlant] = useState(null);
  const [animal, setAnimal] = useState(EMPTY_ANIMAL);
  const [editingAnimal, setEditingAnimal] = useState(null);
  // Photo drafts: undefined = unchanged, null = remove, object = new image (see Photo.jsx)
  const [plantPhoto, setPlantPhoto] = useState(undefined);
  const [animalPhoto, setAnimalPhoto] = useState(undefined);
  const [saving, setSaving] = useState(false);

  const resetPlant = () => { setPlant(EMPTY_PLANT); setEditingPlant(null); setPlantPhoto(undefined); };
  const resetAnimal = () => { setAnimal(EMPTY_ANIMAL); setEditingAnimal(null); setAnimalPhoto(undefined); };

  // Shared add/edit flow for both lists, including photo upload/replacement.
  const saveEntry = async ({ field, editingEntry, values, prefix, draft, reset }) => {
    const base = { ...(editingEntry || {}), ...values, id: editingEntry ? editingEntry.id : newId(prefix) };
    setSaving(true);
    const ok = await commitPhotoDraft({
      profileId: profile.id,
      previousPhotoId: editingEntry?.photoId,
      draft,
      writeEntry: (photoId) => {
        const entry = withPhotoId(base, photoId);
        // New entries are appended at the end (original behavior); edits stay in place.
        return onMutate(field, (list) => (editingEntry ? upsertById(list, entry) : [...list, entry]));
      },
    });
    setSaving(false);
    if (ok) reset();
  };

  const submitPlant = (e) => {
    e.preventDefault();
    if (!plant.name.trim() || saving) return;
    saveEntry({ field: 'plants', editingEntry: editingPlant, values: { ...plant, name: plant.name.trim() }, prefix: 'pl', draft: plantPhoto, reset: resetPlant });
  };

  const submitAnimal = (e) => {
    e.preventDefault();
    if (!animal.name.trim() || saving) return;
    saveEntry({
      field: 'livestock',
      editingEntry: editingAnimal,
      values: { ...animal, name: animal.name.trim(), quantity: Number(animal.quantity) || 1 },
      prefix: 'lv',
      draft: animalPhoto,
      reset: resetAnimal,
    });
  };

  const deleteEntry = async (field, entry, editingEntry, reset) => {
    const ok = await onMutate(field, (list) => removeById(list, entry.id));
    if (!ok) return;
    if (entry.photoId) deletePhoto(entry.photoId).catch((err) => console.warn('Photo cleanup failed:', err));
    if (editingEntry?.id === entry.id) reset();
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
          <InfoTip topic="addToProducts" lang={lang} t={t} />
          {editingPlant && <EditingBadge t={t} />}
        </h3>
        <form onSubmit={submitPlant} className="space-y-2">
          <div className="flex gap-2">
            <input className={inputCls} placeholder={t.plantName} value={plant.name} onChange={(e) => setPlant({ ...plant, name: e.target.value })} required />
            <select className={`${inputCls} max-w-[130px]`} value={plant.placement} onChange={(e) => setPlant({ ...plant, placement: e.target.value })}>
              {PLANT_PLACEMENTS.map((p) => <option key={p} value={p}>{t.placements[p]}</option>)}
            </select>
          </div>
          <PhotoPicker existingPhotoId={editingPlant?.photoId} draft={plantPhoto} onChange={setPlantPhoto} t={t} />
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input className={inputCls} placeholder={t.notes} value={plant.notes} onChange={(e) => setPlant({ ...plant, notes: e.target.value })} />
            <FormButtons editing={!!editingPlant} onCancel={resetPlant} busy={saving} t={t} colorCls="bg-emerald-600 hover:bg-emerald-700" />
          </div>
        </form>
        <div className="space-y-2">
          {(profile.plants || []).map((p) => (
            <div key={p.id} className={rowCls(editingPlant?.id === p.id)}>
              <PhotoThumb photoId={p.photoId} alt={p.name} t={t} />
              <div className="flex-1 min-w-0">
                <span className="font-semibold">{p.name}</span>
                <span className="mx-2 text-xs text-emerald-600 dark:text-emerald-400">({t.placements[p.placement] || p.placement})</span>
                {p.notes && <div className="text-xs text-slate-500">{p.notes}</div>}
              </div>
              <RowActions
                onEdit={() => { setEditingPlant(p); setPlantPhoto(undefined); setPlant({ name: p.name || '', placement: p.placement || 'Midground', notes: p.notes || '' }); }}
                onDelete={() => deleteEntry('plants', p, editingPlant, resetPlant)}
                t={t}
              >
                <AddToProductsButton products={profile.products} type="plant" id={p.id} build={() => productFromPlant(p, t)} onMutate={onMutate} t={t} />
              </RowActions>
            </div>
          ))}
        </div>
      </div>

      {/* Livestock */}
      <div className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-sky-600 dark:text-sky-400">
          <Fish className="w-5 h-5" /> {t.livestock}
          <InfoTip topic="addToProducts" lang={lang} t={t} />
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
          <PhotoPicker existingPhotoId={editingAnimal?.photoId} draft={animalPhoto} onChange={setAnimalPhoto} t={t} />
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input className={inputCls} placeholder={t.notes} value={animal.notes} onChange={(e) => setAnimal({ ...animal, notes: e.target.value })} />
            <FormButtons editing={!!editingAnimal} onCancel={resetAnimal} busy={saving} t={t} colorCls="bg-sky-600 hover:bg-sky-700" />
          </div>
        </form>
        <div className="space-y-2">
          {(profile.livestock || []).map((f) => (
            <div key={f.id} className={rowCls(editingAnimal?.id === f.id)}>
              <PhotoThumb photoId={f.photoId} alt={f.name} t={t} />
              <div className="flex-1 min-w-0">
                <span className="font-semibold">{f.name}</span>
                <span className="mx-2 px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-xs font-bold">×{f.quantity}</span>
                <span className="text-xs text-slate-500">{t.livestockCategories[f.category] || f.category}</span>
                {f.notes && <div className="text-xs text-slate-500">{f.notes}</div>}
              </div>
              <RowActions
                onEdit={() => { setEditingAnimal(f); setAnimalPhoto(undefined); setAnimal({ name: f.name || '', category: f.category || 'Fish', quantity: f.quantity || 1, notes: f.notes || '' }); }}
                onDelete={() => deleteEntry('livestock', f, editingAnimal, resetAnimal)}
                t={t}
              >
                <AddToProductsButton products={profile.products} type="livestock" id={f.id} build={() => productFromLivestock(f, t)} onMutate={onMutate} t={t} />
              </RowActions>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
