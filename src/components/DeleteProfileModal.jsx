import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { hashPassword } from '../utils/calculations';

// Mounted only while open (see App.jsx), so the password field always starts empty.
export default function DeleteProfileModal({ onClose, profile, onConfirm, t }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async (e) => {
    e.preventDefault();
    const enteredHash = await hashPassword(password.trim());
    if (enteredHash !== profile.deletePasswordHash) {
      setError(t.wrongPassword);
      return;
    }
    setDeleting(true);
    try {
      await onConfirm(profile.id);
      onClose();
    } catch (err) {
      console.error('Failed to delete profile:', err);
      setError(t.deleteError);
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center gap-3 text-red-600 mb-3">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <h2 className="text-lg font-bold">{t.deleteProfile}: {profile.name}</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">{t.deleteWarning}</p>
        {error && <div className="mb-3 rounded-lg bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 p-2 text-sm">{error}</div>}
        <form onSubmit={handleConfirm} className="space-y-4">
          <input
            type="password"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            placeholder={t.deletePassword}
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(''); }}
            autoFocus
          />
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm">
              {t.cancel}
            </button>
            <button type="submit" disabled={deleting} className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60">
              {t.confirmDelete}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
