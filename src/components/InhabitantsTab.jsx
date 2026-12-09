import React, { useState } from 'react';
import { Fish, Leaf, Trash2 } from 'lucide-react';

export default function InhabitantsTab({ profile, onUpdate, t, lang }) {
  const [plant, setPlant] = useState({ name: '', placement: 'Midground', notes: '' });
  const [animal, setAnimal] = useState({ name: '', category: 'Fish', quantity: 1, notes: '' });

  const addPlant = (e) => {
    e.preventDefault();
    if (!plant.name.trim()) return;
    onUpdate({ plants: [...(profile.plants || []), { ...plant, id: `pl_${Date.now()}` }] });
    setPlant({ name: '', placement: 'Midground', notes: '' });
  };

  const addAnimal = (e) => {
    e.preventDefault();
    if (!animal.name.trim()) return;
    onUpdate({ livestock: [...(profile.livestock || []), { ...animal, quantity: Number(animal.quantity) || 1, id: `lv_${Date.now()}` }] });
    setAnimal({ name: '', category: 'Fish', quantity: 1, notes: '' });
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Plants */}
      <div className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <Leaf className="w-5 h-5" /> {t.plants}
        </h3>
        <form onSubmit={addPlant} className="space-y-2">
          <div className="flex gap-2">
            <input className={inputCls} placeholder={lang === 'he' ? 'שם הצמח' : 'Plant name'} value={plant.name} onChange={(e) => setPlant({ ...plant, name: e.target.value })} required />
            <select className={`${inputCls} max-w-[130px]`} value={plant.placement} onChange={(e) => setPlant({ ...plant, placement: e.target.value })}>
              <option value="Foreground">Foreground</option>
              <option value="Midground">Midground</option>
              <option value="Background">Background</option>
              <option value="Epiphyte">Epiphyte</option>
              <option value="Floating">Floating</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input className={inputCls} placeholder={t.notes} value={plant.notes} onChange={(e) => setPlant({ ...plant, notes: e.target.value })} />
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-sm">{t.add}</button>
          </div>
        </form>
        <div className="space-y-2">
          {(profile.plants || []).map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3 text-sm">
              <div>
                <span className="font-semibold">{p.name}</span>
                <span className="mx-2 text-xs text-emerald-600 dark:text-emerald-400">({p.placement})</span>
                {p.notes && <div className="text-xs text-slate-500">{p.notes}</div>}
              </div>
              <button onClick={() => onUpdate({ plants: profile.plants.filter((x) => x.id !== p.id) })} className="text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      </div>

      {/* Livestock */}
      <div className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-sky-600 dark:text-sky-400">
          <Fish className="w-5 h-5" /> {t.livestock}
        </h3>
        <form onSubmit={addAnimal} className="space-y-2">
          <div className="flex gap-2">
            <input className={inputCls} placeholder={lang === 'he' ? 'מין (למשל קרדינל טטרה)' : 'Species'} value={animal.name} onChange={(e) => setAnimal({ ...animal, name: e.target.value })} required />
            <input type="number" min="1" className={`${inputCls} max-w-[75px]`} value={animal.quantity} onChange={(e) => setAnimal({ ...animal, quantity: e.target.value })} />
            <select className={`${inputCls} max-w-[110px]`} value={animal.category} onChange={(e) => setAnimal({ ...animal, category: e.target.value })}>
              <option value="Fish">Fish</option>
              <option value="Shrimp">Shrimp</option>
              <option value="Snail">Snail</option>
              <option value="Coral">Coral</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input className={inputCls} placeholder={t.notes} value={animal.notes} onChange={(e) => setAnimal({ ...animal, notes: e.target.value })} />
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-sky-600 text-white text-sm">{t.add}</button>
          </div>
        </form>
        <div className="space-y-2">
          {(profile.livestock || []).map((f) => (
            <div key={f.id} className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3 text-sm">
              <div>
                <span className="font-semibold">{f.name}</span>
                <span className="mx-2 px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-xs font-bold">×{f.quantity}</span>
                <span className="text-xs text-slate-500">{f.category}</span>
                {f.notes && <div className="text-xs text-slate-500">{f.notes}</div>}
              </div>
              <button onClick={() => onUpdate({ livestock: profile.livestock.filter((x) => x.id !== f.id) })} className="text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
