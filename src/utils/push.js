// Device capability checks for phone notifications (pure browser checks, no Firebase).
// Per-device flag (localStorage): id of this device's pushTokens document, set once enabled.
export const PUSH_TOKEN_STORAGE_KEY = 'aq_push_token';

export function isFramed() {
  try {
    return window.self !== window.top;
  } catch {
    return true; // cross-origin access to window.top throws => we are framed
  }
}

export function isIOS() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
}

// One of: 'notConfigured' | 'framed' | 'iosInstall' | 'unsupported' | 'denied' | 'enabled' | 'available'
// `configured`: whether the app has a VAPID key (PUSH_VAPID_KEY in services/firebase.js).
export function pushDeviceState(configured) {
  if (!configured) return 'notConfigured';
  if (isFramed()) return 'framed';
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!supported) return isIOS() && !isStandalone() ? 'iosInstall' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'granted' && localStorage.getItem(PUSH_TOKEN_STORAGE_KEY)) return 'enabled';
  return 'available';
}

// IANA time zone of this browser; stored on tasks so the server sends at the user's local time.
export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
