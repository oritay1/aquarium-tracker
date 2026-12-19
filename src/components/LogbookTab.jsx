import React, { useState, useRef } from 'react';
import { ClipboardList } from 'lucide-react';
import { LOG_CATEGORIES } from '../config/catalogs';
import { getTodayISO, formatDate } from '../utils/calculations';
import { newId, sortByDateDesc, upsertById, removeById } from '../utils/lists';
import RowActions, { FormButtons, EditingBadge } from './RowActions';
import { PhotoPicker, PhotoThumb } from './Photo';
import { commitPhotoDraft, withPhotoId } from '../utils/photos';
import { deletePhoto } from '../services/firebase';

export default function LogbookTab({ profile, onMutate, t }) {
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState('General');
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState(null);
  const [photo, setPhoto] = useState(undefined); // draft, see Photo.jsx
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  const resetForm = () => {
    setNotes('');
    setDate(getTodayISO());
    setCategory('General');
    setEditing(null);
    setPhoto(undefined);
  };

  const startEdit = (m) => {
    setDate(m.date);
    setCategory(m.category || 'General');
    setNotes(m.notes || '');
    setEditing(m);
    setPhoto(undefined);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!notes.trim() || saving) return;
    const entry = { ...(editing || {}), id: editing ? editing.id : newId('lg'), date, category, notes: notes.trim() };
    setSaving(true);
    const ok = await commitPhotoDraft({
      profileId: profile.id,
      previousPhotoId: editing?.photoId,
      draft: photo,
      writeEntry: (photoId) => onMutate('maintenanceLogs', (list) => sortByDateDesc(upsertById(list, withPhotoId(entry, photoId)))),
    });
    setSaving(false);
    if (ok) resetForm();
  };

  const handleDelete = async (m) => {
    const ok = await onMutate('maintenanceLogs', (list) => removeById(list, m.id));
    if (!ok) return;
    if (m.photoId) deletePhoto(m.photoId).catch((err) => console.warn('Photo cleanup failed:', err));
    if (editing?.id === m.id) resetForm();
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <form ref={formRef} onSubmit={handleSubmit} className={`rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border space-y-3 scroll-mt-20 ${editing ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
        <h3 className="font-bold flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-indigo-500" /> {t.logbook}
          {editing && <EditingBadge t={t} />}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {LOG_CATEGORIES.map((c) => <option key={c} value={c}>{t.logCategories[c]}</option>)}
          </select>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input className={inputCls} placeholder={t.notes} value={notes} onChange={(e) => setNotes(e.target.value)} required />
          <FormButtons editing={!!editing} onCancel={resetForm} busy={saving} t={t} colorCls="bg-indigo-600 hover:bg-indigo-700" />
        </div>
        <PhotoPicker existingPhotoId={editing?.photoId} draft={photo} onChange={setPhoto} t={t} />
      </form>

      <div className="space-y-2">
        {(profile.maintenanceLogs || []).map((m) => (
          <div key={m.id} className={`flex items-start justify-between gap-3 rounded-xl bg-white dark:bg-slate-800 p-4 border ${editing?.id === m.id ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
            <div className="flex items-start gap-3 min-w-0">
              <PhotoThumb photoId={m.photoId} alt={m.notes} t={t} />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{formatDate(m.date)} • {t.logCategories[m.category] || m.category}</div>
                <div className="text-sm mt-1">{m.notes}</div>
              </div>
            </div>
            <RowActions onEdit={() => startEdit(m)} onDelete={() => handleDelete(m)} t={t} />
          </div>
        ))}
      </div>
    </div>
  );
}
