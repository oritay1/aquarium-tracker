import React, { useRef, useState } from 'react';
import { Camera, ImageOff, X } from 'lucide-react';
import usePhoto from '../hooks/usePhoto';
import Tooltip from './Tooltip';
import { compressImage } from '../utils/images';

// Full-screen preview.
function Lightbox({ src, alt, onClose, t }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" onClick={onClose} role="dialog" aria-modal="true">
      <span className="absolute top-3 end-3">
        <Tooltip label={t.dismiss}>
          <button type="button" onClick={onClose} className="p-2 rounded-full bg-black/50 text-white hover:bg-black/70" aria-label={t.dismiss}>
            <X className="w-5 h-5" />
          </button>
        </Tooltip>
      </span>
      <img src={src} alt={alt} className="max-w-full max-h-full rounded-lg shadow-2xl object-contain" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

// Thumbnail for a stored photo; click to enlarge.
export function PhotoThumb({ photoId, alt, t, size = 'w-12 h-12' }) {
  const { photo, loading, error } = usePhoto(photoId);
  const [open, setOpen] = useState(false);
  if (!photoId) return null;
  if (loading) return <div className={`${size} rounded-lg bg-slate-200 dark:bg-slate-700 animate-pulse shrink-0`} />;
  if (error || !photo) {
    return (
      <Tooltip label={t.photoLoadError}>
        <div className={`${size} rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400 shrink-0`} aria-label={t.photoLoadError}>
          <ImageOff className="w-4 h-4" />
        </div>
      </Tooltip>
    );
  }
  return (
    <>
      <Tooltip label={t.viewPhoto} className="shrink-0">
        <button type="button" onClick={() => setOpen(true)} className={`${size} rounded-lg overflow-hidden shrink-0 ring-1 ring-slate-200 dark:ring-slate-700 hover:ring-teal-500`} aria-label={t.viewPhoto}>
          <img src={photo.dataUrl} alt={alt} className="w-full h-full object-cover" />
        </button>
      </Tooltip>
      {open && <Lightbox src={photo.dataUrl} alt={alt} onClose={() => setOpen(false)} t={t} />}
    </>
  );
}

// Picker for add/edit forms. Shows the current (stored or newly chosen) photo with change/remove actions.
export function PhotoPicker({ existingPhotoId, draft, onChange, t }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const showExisting = draft === undefined && existingPhotoId;
  const hasPhoto = !!(draft || showExisting);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await compressImage(file));
    } catch (err) {
      setError(err.message === 'image-too-large' ? t.photoTooLarge : t.photoReadError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      {draft ? (
        <img src={draft.dataUrl} alt="" className="w-12 h-12 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700" />
      ) : showExisting ? (
        <PhotoThumb photoId={existingPhotoId} alt="" t={t} />
      ) : null}
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60"
      >
        <Camera className="w-4 h-4" /> {busy ? t.photoProcessing : hasPhoto ? t.changePhoto : t.addPhoto}
      </button>
      {hasPhoto && (
        <button type="button" onClick={() => onChange(existingPhotoId ? null : undefined)} className="text-xs text-red-600 dark:text-red-400 hover:underline">
          {t.removePhoto}
        </button>
      )}
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </div>
  );
}
