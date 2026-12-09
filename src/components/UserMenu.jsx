import React, { useEffect, useRef, useState } from 'react';
import { LogOut, HelpCircle } from 'lucide-react';
import { signOutUser } from '../services/firebase';
import Tooltip from './Tooltip';

// Google profile picture (falls back to the first letter) with a small account menu.
export function Avatar({ user, size = 'w-8 h-8' }) {
  const [failed, setFailed] = useState(false);
  const initial = (user.displayName || user.email || '?').trim().charAt(0).toUpperCase();
  if (user.photoURL && !failed) {
    return (
      <img
        src={user.photoURL}
        alt=""
        referrerPolicy="no-referrer" // googleusercontent.com may refuse requests that carry a referrer
        onError={() => setFailed(true)}
        className={`${size} rounded-full object-cover`}
      />
    );
  }
  return (
    <span className={`${size} rounded-full bg-teal-600 text-white flex items-center justify-center text-sm font-bold`}>{initial}</span>
  );
}

export default function UserMenu({ user, t, onOpenTutorial }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <Tooltip label={open ? '' : `${t.tipAccount}${user.displayName || user.email ? ` (${user.displayName || user.email})` : ''}`}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex rounded-full ring-2 ring-transparent hover:ring-teal-500 focus:outline-none focus-visible:ring-teal-500"
          aria-label={t.account}
          aria-expanded={open}
        >
          <Avatar user={user} />
        </button>
      </Tooltip>
      {open && (
        <div className="absolute end-0 mt-2 w-64 rounded-xl bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700 z-40 overflow-hidden">
          <div className="flex items-center gap-3 p-3 border-b border-slate-200 dark:border-slate-700">
            <Avatar user={user} size="w-10 h-10" />
            <div className="min-w-0">
              {user.displayName && <div className="text-sm font-semibold truncate">{user.displayName}</div>}
              <div className="text-xs text-slate-500 truncate" dir="ltr">{user.email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setOpen(false); onOpenTutorial(); }}
            className="w-full flex items-center gap-2 text-start px-3 py-2.5 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <HelpCircle className="w-4 h-4" /> {t.openTutorial}
          </button>
          <button
            type="button"
            onClick={() => { setOpen(false); signOutUser(); }}
            className="w-full flex items-center gap-2 text-start px-3 py-2.5 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <LogOut className="w-4 h-4 rtl:-scale-x-100" /> {t.signOut}
          </button>
        </div>
      )}
    </div>
  );
}
