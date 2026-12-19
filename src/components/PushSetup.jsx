import React, { useState } from 'react';
import { Bell, BellOff, BellRing, ExternalLink } from 'lucide-react';
import { PUSH_VAPID_KEY, enablePushNotifications, disablePushNotifications, showTestNotification } from '../services/firebase';
import { pushDeviceState, PUSH_TOKEN_STORAGE_KEY } from '../utils/push';
import InfoTip from './InfoTip';

// Per-device switch for phone notifications (shown at the top of the Schedule tab).
// Which tasks notify is set per task (`notify`); this card only registers/unregisters this device.
export default function PushSetup({ uid, t, lang }) {
  const [state, setState] = useState(() => pushDeviceState(!!PUSH_VAPID_KEY));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const enable = async () => {
    setBusy(true);
    setMessage('');
    try {
      const tokenId = await enablePushNotifications(uid);
      localStorage.setItem(PUSH_TOKEN_STORAGE_KEY, tokenId);
    } catch (err) {
      console.error('Enabling notifications failed:', err);
      if (err?.message !== 'push-dismissed' && err?.message !== 'push-denied') setMessage(t.pushError);
    }
    setState(pushDeviceState(!!PUSH_VAPID_KEY));
    setBusy(false);
  };

  const disable = async () => {
    setBusy(true);
    setMessage('');
    try {
      await disablePushNotifications(localStorage.getItem(PUSH_TOKEN_STORAGE_KEY));
      localStorage.removeItem(PUSH_TOKEN_STORAGE_KEY);
    } catch (err) {
      console.error('Disabling notifications failed:', err);
      setMessage(t.pushError);
    }
    setState(pushDeviceState(!!PUSH_VAPID_KEY));
    setBusy(false);
  };

  const test = async () => {
    setMessage('');
    try {
      await showTestNotification(t.pushTestTitle, t.pushTestBody);
    } catch (err) {
      console.error('Test notification failed:', err);
      setMessage(t.pushError);
    }
  };

  const btn = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-60';
  const note = {
    notConfigured: t.pushNotConfigured,
    framed: t.pushFramed,
    iosInstall: t.pushIosInstall,
    unsupported: t.pushUnsupported,
    denied: t.pushDenied,
  }[state];
  const appUrl = `${window.location.origin}${window.location.pathname}`;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-800 p-4 shadow-sm border border-slate-200 dark:border-slate-700 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-sm flex items-center gap-2">
          {state === 'enabled' ? <BellRing className="w-4 h-4 text-emerald-500" /> : <Bell className="w-4 h-4 text-violet-500" />}
          {t.pushTitle}
          <InfoTip topic="pushNotifications" lang={lang} t={t} />
        </h3>
        <div className="flex flex-wrap gap-2">
          {state === 'available' && (
            <button type="button" onClick={enable} disabled={busy} className={`${btn} bg-violet-600 hover:bg-violet-700 text-white`}>
              <Bell className="w-3.5 h-3.5" /> {busy ? t.pushWorking : t.pushEnable}
            </button>
          )}
          {state === 'enabled' && (
            <>
              <button type="button" onClick={test} disabled={busy} className={`${btn} bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200`}>
                <BellRing className="w-3.5 h-3.5" /> {t.pushTest}
              </button>
              <button type="button" onClick={disable} disabled={busy} className={`${btn} bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200`}>
                <BellOff className="w-3.5 h-3.5" /> {busy ? t.pushWorking : t.pushDisable}
              </button>
            </>
          )}
          {state === 'framed' && (
            <a href={appUrl} target="_blank" rel="noopener noreferrer" className={`${btn} bg-violet-600 hover:bg-violet-700 text-white`}>
              <ExternalLink className="w-3.5 h-3.5" /> {t.pushOpenNewTab}
            </a>
          )}
        </div>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">
        {state === 'enabled' ? t.pushEnabled : note || t.pushIntro}
      </p>
      {message && <p className="text-xs text-red-600 dark:text-red-400">{message}</p>}
    </div>
  );
}
