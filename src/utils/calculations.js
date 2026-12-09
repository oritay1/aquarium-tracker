import { LIGHT_SPECTRUM_TYPES, MOUNTING_TYPES } from '../config/catalogs';

export function calculateTankVolumes(lengthCm, widthCm, heightCm, glassThicknessMm = 0) {
  const L = Number(lengthCm) || 0;
  const W = Number(widthCm) || 0;
  const H = Number(heightCm) || 0;
  const tCm = (Number(glassThicknessMm) || 0) / 10;

  if (L <= 0 || W <= 0 || H <= 0) return { gross: 0, net: 0 };

  const gross = (L * W * H) / 1000;
  const innerL = Math.max(0, L - 2 * tCm);
  const innerW = Math.max(0, W - 2 * tCm);
  const innerH = Math.max(0, H - tCm);
  const net = (innerL * innerW * innerH) / 1000;

  return {
    gross: Math.round(gross * 10) / 10,
    net: Math.round(net * 10) / 10,
  };
}

// Parse a "YYYY-MM-DD" string as a LOCAL calendar date (new Date("YYYY-MM-DD") parses as UTC).
export function parseLocalDate(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

// Format a Date as a LOCAL "YYYY-MM-DD" string (toISOString() would shift to UTC).
export function toLocalISODate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Display format for stored "YYYY-MM-DD" dates: "DD/MM/YYYY" (or "DD/MM" when short).
// Storage stays ISO (sortable, timezone-free); only the UI uses this. Digits and "/" form one
// left-to-right run in RTL text, so the day is always on the left.
export function formatDate(dateStr, { short = false } = {}) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!m) return dateStr || '';
  return short ? `${m[3]}/${m[2]}` : `${m[3]}/${m[2]}/${m[1]}`;
}

export function getISODateDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toLocalISODate(d);
}

// Liters for a water change of `percentage` %, using the profile's actual volume (or net volume).
export function estimateWaterChangeLiters(profile, percentage) {
  const vol = Number(profile.actualVolume) || calculateTankVolumes(profile.length, profile.width, profile.height, profile.glassThickness).net;
  return vol > 0 ? Math.round(((vol * (Number(percentage) || 0)) / 100) * 10) / 10 : 0;
}

export function daysSince(dateStr) {
  if (!dateStr) return null;
  const start = parseLocalDate(dateStr);
  if (!start) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  // Math.round (not floor) so a 23h/25h DST day still counts as one full day.
  return Math.max(0, Math.round((now - start) / (1000 * 60 * 60 * 24)));
}

export function estimateCO2(ph, kh) {
  const p = Number(ph);
  const k = Number(kh);
  if (!p || !k || p <= 0 || k <= 0) return null;
  const co2 = 3 * k * Math.pow(10, 7 - p);
  return Math.round(co2 * 10) / 10;
}

export function calculatePhotoperiodHours(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if (isNaN(sh) || isNaN(eh)) return 0;
  let diff = (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0));
  if (diff < 0) diff += 24 * 60;
  return Math.round((diff / 60) * 100) / 100;
}

export function calculateLightingMetrics(profile) {
  const lights = (profile.lights || []).filter((l) => l.active !== false);
  const L = Number(profile.length) || 0;
  const W = Number(profile.width) || 0;
  const H = Number(profile.height) || 0;
  const tCm = (Number(profile.glassThickness) || 0) / 10;
  const actualVol = Number(profile.actualVolume) || calculateTankVolumes(L, W, H, profile.glassThickness).net;

  if (lights.length === 0 || L <= 0 || W <= 0 || H <= 0) {
    return { valid: false };
  }

  for (const light of lights) {
    if (!Number(light.lumens) || !light.spectrum) {
      return { valid: false };
    }
  }

  const innerL = Math.max(1, L - 2 * tCm);
  const innerW = Math.max(1, W - 2 * tCm);
  const innerH = Math.max(1, H - tCm);
  const surfaceAreaM2 = (innerL * innerW) / 10000;

  const depthM = Math.max(0.1, (innerH - 8) / 100);
  const attenuationAlpha = 1.4;

  let totalLumens = 0;
  let totalWatts = 0;
  let totalEffectivePPF = 0;
  let weightedHoursNumerator = 0;

  for (const light of lights) {
    const qty = Number(light.quantity) || 1;
    const lumens = Number(light.lumens) || 0;
    const watts = Number(light.watts) || 0;
    const dimming = (light.dimming !== undefined && light.dimming !== '' ? Number(light.dimming) : 100) / 100;

    const specObj = LIGHT_SPECTRUM_TYPES.find((s) => s.id === light.spectrum) || LIGHT_SPECTRUM_TYPES[0];
    const mountObj = MOUNTING_TYPES.find((m) => m.id === light.mounting) || MOUNTING_TYPES[0];

    const heightPenalty = light.mounting === 'mounted' && Number(light.heightAboveWater) > 0
      ? Math.max(0.7, 1 - Number(light.heightAboveWater) * 0.012)
      : 1;

    const effLumens = qty * lumens * dimming;
    const ppf = effLumens * specObj.ppfPerLumen;
    const effPPF = ppf * mountObj.efficiency * heightPenalty;

    totalLumens += effLumens;
    totalWatts += qty * watts * dimming;
    totalEffectivePPF += effPPF;

    const hours = calculatePhotoperiodHours(light.startTime, light.endTime);
    weightedHoursNumerator += effPPF * hours;
  }

  const ppfdSurface = totalEffectivePPF / surfaceAreaM2;
  const ppfdSubstrate = Math.round(ppfdSurface * Math.exp(-attenuationAlpha * depthM));
  const avgHours = totalEffectivePPF > 0 ? weightedHoursNumerator / totalEffectivePPF : 0;
  const dli = Math.round(ppfdSubstrate * avgHours * 0.0036 * 100) / 100;
  const lumensPerLiter = actualVol > 0 ? Math.round((totalLumens / actualVol) * 10) / 10 : 0;

  let level = 'low';
  if (ppfdSubstrate >= 100) level = 'high';
  else if (ppfdSubstrate >= 60) level = 'medium-high';
  else if (ppfdSubstrate >= 30) level = 'medium';

  return {
    valid: true,
    totalWatts: Math.round(totalWatts * 10) / 10,
    totalLumens: Math.round(totalLumens),
    lumensPerLiter,
    ppfdSurface: Math.round(ppfdSurface),
    ppfdSubstrate,
    dli,
    avgHours: Math.round(avgHours * 10) / 10,
    level,
  };
}

export async function hashPassword(password) {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getTodayISO() {
  return toLocalISODate(new Date());
}

// Resolve the target range for a water parameter, applying tank-type overrides (e.g. saltwater pH/KH).
export function getParamRange(param, tankType = 'freshwater') {
  const override = param.overrides?.[tankType] || {};
  return {
    min: override.min ?? param.min,
    max: override.max ?? param.max,
    warnMin: override.warnMin ?? param.warnMin,
    warnMax: override.warnMax ?? param.warnMax,
  };
}

// Classify a measured value: 'ok' (inside target), 'warn' (outside target), 'danger' (beyond warn limits).
export function getParamStatus(param, value, tankType = 'freshwater') {
  const v = Number(value);
  if (value === undefined || value === null || value === '' || Number.isNaN(v)) return null;
  const r = getParamRange(param, tankType);
  if ((r.warnMax !== undefined && v > r.warnMax) || (r.warnMin !== undefined && v < r.warnMin)) return 'danger';
  if (v > r.max || v < r.min) return 'warn';
  return 'ok';
}
