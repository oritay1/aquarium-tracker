import React, { useState } from 'react';
import { LogIn, ExternalLink } from 'lucide-react';
import { signInWithGoogle } from '../services/firebase';

// True when running inside an <iframe> (e.g. embedded in Google Sites).
const inIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true; // cross-origin access to window.top throws => we are framed
  }
})();

export default function SignInScreen({ t }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Sign-in failed:', err);
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // User closed the popup: not an error worth showing.
      } else if (code === 'auth/popup-blocked') {
        setError(t.popupBlocked);
      } else if (code === 'auth/operation-not-allowed' || code === 'auth/unauthorized-domain' || code === 'auth/configuration-not-found') {
        setError(t.signInNotConfigured);
      } else {
        setError(t.signInError);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 rounded-2xl bg-white dark:bg-slate-800 p-8 border border-slate-200 dark:border-slate-700 text-center space-y-5">
      <h2 className="text-xl font-bold">{t.signInTitle}</h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">{t.signInSubtitle}</p>

      {error && <div role="alert" className="rounded-lg bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 p-3 text-sm">{error}</div>}

      <button
        onClick={handleSignIn}
        disabled={busy}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-60"
      >
        <LogIn className="w-4 h-4 rtl:-scale-x-100" /> {busy ? t.signingIn : t.signInWithGoogle}
      </button>

      {inIframe && (
        <div className="pt-2 space-y-2 text-xs text-slate-500 dark:text-slate-400">
          <p>{t.iframeHint}</p>
          <a href={window.location.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline">
            <ExternalLink className="w-3.5 h-3.5" /> {t.openInNewTab}
          </a>
        </div>
      )}
    </div>
  );
}
