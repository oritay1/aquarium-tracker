// Secure parser for water-test JSON pasted by the user (an AI reply to config/waterAiPrompts.js).
// Same hardening as utils/productImport.js (see utils/importSafety.js): size cap before parsing,
// JSON.parse only, own-property reads of whitelisted keys into fresh objects, sanitized text.
// Values must be finite numbers inside a plausible physical range for the parameter; anything else is
// dropped and counted. Only parameters of the profile's tank type are accepted. Nothing is written here.
import { WATER_PARAMETERS } from '../config/catalogs';
import { WATER_IMPORT_LIMITS as L } from '../config/waterAiPrompts';
import { own, cleanText, cleanDate, parseJsonReply, listFrom } from './importSafety';
import { newId } from './lists';

// Plausible physical bounds (inclusive) in the app's units, far wider than the target ranges.
const BOUNDS = {
  nh3: [0, 50], no2: [0, 50], no3: [0, 1000], ph: [0, 14], gh: [0, 100], kh: [0, 100], cl2: [0, 50],
  co2: [0, 500], temp: [0, 45], tds: [0, 5000], po4: [0, 100], fe: [0, 50], salinity: [1, 1.05],
  ca: [0, 2000], mg: [0, 5000],
};
const ALL_PARAM_KEYS = new Set(WATER_PARAMETERS.map((p) => p.key));
const META_KEYS = new Set(['date', 'notes', 'values']);

// A number, or a short string like "7.2", "7,2", "<0.25", "~20 mg/L", "8.1 dKH". Ranges ("0-5") and
// anything else are rejected. Rounded to 4 decimals (salinity needs 3).
export function parseReading(value, key) {
  let n;
  if (typeof value === 'number') n = value;
  else if (typeof value === 'string') {
    const s = cleanText(value, 40);
    const m = s.match(/^[<>≤≥~≈]?\s*(\d+(?:[.,]\d+)?)\s*[a-zA-Z°%/µ ]*$/);
    if (!m) return undefined;
    n = Number(m[1].replace(',', '.'));
  } else return undefined;
  const [min, max] = BOUNDS[key] || [0, 1e5];
  if (!Number.isFinite(n) || n < min || n > max) return undefined;
  return Math.round(n * 10000) / 10000;
}

const sameReading = (a, b, keys) => a.date === b.date && keys.every((k) => (a[k] === undefined ? b[k] === undefined : Number(a[k]) === b[k]));

// Returns { ok: true, items: [{ test, dated }], warnings } or { ok: false, error, message? } where
// error is 'empty' | 'tooLarge' | 'notJson' | 'noTests' | 'tooMany' | 'duplicates' | 'aiProblem'.
// `fallbackDate` is used for tests without a (valid, not future) date; `existing` = profile.waterTests,
// so re-importing the same results is skipped.
export function parseWaterTestImport(text, { tankType = 'freshwater', fallbackDate, today, existing = [] } = {}) {
  const parsed = parseJsonReply(text, L.textChars);
  if (!parsed.ok) return parsed;
  const items = listFrom(parsed.data, 'tests');
  if (!items) return { ok: false, error: 'noTests' };
  if (items.length > L.tests) return { ok: false, error: 'tooMany' };

  const keys = WATER_PARAMETERS.filter((p) => p.types.includes(tankType)).map((p) => p.key);
  const allowed = new Set(keys);
  const warnings = { unknownKeys: 0, invalidValues: 0, otherType: 0, skipped: 0, badDate: 0, duplicates: 0 };
  const out = [];

  for (const raw of items) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { warnings.skipped += 1; continue; }
    // Values may be flat (as the prompt asks) or nested under "values"; flat wins.
    const nested = own(raw, 'values') && raw.values && typeof raw.values === 'object' && !Array.isArray(raw.values) ? raw.values : null;
    const sources = nested ? [nested, raw] : [raw];
    const test = { id: newId('wt') };
    let count = 0;
    for (const src of sources) {
      for (const k of Object.keys(src)) {
        if (src === raw && META_KEYS.has(k)) continue;
        if (!allowed.has(k)) {
          if (ALL_PARAM_KEYS.has(k)) warnings.otherType += 1;
          else warnings.unknownKeys += 1;
          continue;
        }
        const n = parseReading(src[k], k);
        if (n === undefined) { if (src[k] !== null && src[k] !== '') warnings.invalidValues += 1; continue; }
        if (test[k] === undefined) count += 1;
        test[k] = n;
      }
    }
    if (!count) { warnings.skipped += 1; continue; }

    let date = own(raw, 'date') ? cleanDate(raw.date) : undefined;
    if (own(raw, 'date') && (!date || (today && date > today))) { warnings.badDate += 1; date = undefined; }
    const ordered = { id: test.id, date: date || fallbackDate };
    keys.forEach((k) => { if (test[k] !== undefined) ordered[k] = test[k]; });
    ordered.notes = own(raw, 'notes') ? cleanText(raw.notes, L.notes) : '';

    if (date && existing.some((e) => e && sameReading(e, ordered, keys))) { warnings.duplicates += 1; continue; }
    out.push({ test: ordered, dated: !!date });
  }

  if (!out.length) {
    if (warnings.duplicates) return { ok: false, error: 'duplicates' };
    const data = parsed.data;
    const problem = data && typeof data === 'object' && !Array.isArray(data) && own(data, 'problem') ? cleanText(data.problem, L.problem) : '';
    return problem ? { ok: false, error: 'aiProblem', message: problem } : { ok: false, error: 'noTests' };
  }
  out.sort((a, b) => (a.test.date < b.test.date ? 1 : a.test.date > b.test.date ? -1 : 0));
  return { ok: true, items: out, warnings };
}
