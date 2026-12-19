// Secure parser for product JSON pasted by the user (typically produced by an AI from the fixed prompt
// in config/aiPrompt.js). Treat the input as hostile:
//   - size-capped BEFORE parsing; JSON.parse only (never eval / Function / innerHTML);
//   - only whitelisted keys are copied into fresh objects (unknown keys, "__proto__", "constructor"
//     etc. are never read into anything), so prototype pollution is impossible;
//   - every value is type-checked, length-capped and stripped of control / bidi-override characters;
//   - enums fall back to safe defaults, numbers are range-checked, dates validated, links http(s) only;
//   - nothing is written here: the result is shown for review and saved by the caller.
import { PRODUCT_CATEGORY_KEYS, PRODUCT_STATUSES, PRODUCT_LIMITS as L } from '../config/products';
import { parseLocalDate } from './calculations';
import { newId } from './lists';
import { compactProduct } from './products';

const ALLOWED_KEYS = new Set([
  'name', 'brand', 'model', 'category', 'status', 'price', 'salePrice', 'quantity',
  'purchaseDate', 'store', 'link', 'notes', 'fields',
]);
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
// C0/C1 controls (except tab/newline) and Unicode bidi overrides/isolates, zero-width chars.
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export function cleanText(value, max, { multiline = false } = {}) {
  if (typeof value === 'number' || typeof value === 'boolean') value = String(value);
  if (typeof value !== 'string') return '';
  let s = value.replace(UNSAFE_CHARS, '');
  s = multiline ? s.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ');
  return s.trim().slice(0, max);
}

function cleanNumber(value, { max, integer = false }) {
  let n = value;
  if (typeof n === 'string') n = Number(n.replace(/[₪$€,\s]|ILS|NIS|ש"ח|ש״ח/gi, ''));
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > max) return undefined;
  return integer ? Math.round(n) : Math.round(n * 100) / 100;
}

function cleanDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const d = parseLocalDate(value);
  if (!d || d.getFullYear() < 1990 || d.getFullYear() > 2100) return undefined;
  // Reject impossible dates such as 2026-02-31 (Date rolls them over).
  const [y, m, day] = value.split('-').map(Number);
  return d.getFullYear() === y && d.getMonth() + 1 === m && d.getDate() === day ? value : undefined;
}

function cleanLink(value) {
  const s = cleanText(value, L.link);
  if (!s) return undefined;
  try {
    const url = new URL(s);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href.slice(0, L.link) : undefined;
  } catch {
    return undefined;
  }
}

function matchEnum(value, allowed, fallback) {
  if (typeof value !== 'string') return fallback;
  const v = value.trim().toLowerCase().replace(/[\s_-]/g, '');
  return allowed.find((a) => a.toLowerCase() === v) || fallback;
}

// One product object → sanitized product, or null if it has no usable name.
export function sanitizeProduct(raw, warnings) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const unknown = Object.keys(raw).filter((k) => !ALLOWED_KEYS.has(k));
  if (unknown.length) warnings.unknownKeys += unknown.length;

  const name = own(raw, 'name') ? cleanText(raw.name, L.name) : '';
  if (!name) return null;
  const status = own(raw, 'status') ? matchEnum(raw.status, PRODUCT_STATUSES, 'inUse') : 'inUse';
  const fields = [];
  if (own(raw, 'fields') && Array.isArray(raw.fields)) {
    for (const f of raw.fields.slice(0, L.fields)) {
      if (!f || typeof f !== 'object' || Array.isArray(f)) continue;
      const label = own(f, 'label') ? cleanText(f.label, L.fieldLabel) : '';
      const value = own(f, 'value') ? cleanText(f.value, L.fieldValue) : '';
      if (label && value) fields.push({ id: newId('pf'), label, value });
    }
    if (raw.fields.length > L.fields) warnings.truncatedFields = true;
  }
  return compactProduct({
    id: newId('pr'),
    name,
    brand: own(raw, 'brand') ? cleanText(raw.brand, L.short) : undefined,
    model: own(raw, 'model') ? cleanText(raw.model, L.short) : undefined,
    category: own(raw, 'category') ? matchEnum(raw.category, PRODUCT_CATEGORY_KEYS, 'Other') : 'Other',
    status,
    price: own(raw, 'price') ? cleanNumber(raw.price, { max: L.maxPrice }) : undefined,
    salePrice: status === 'sold' && own(raw, 'salePrice') ? cleanNumber(raw.salePrice, { max: L.maxPrice }) : undefined,
    quantity: own(raw, 'quantity') ? cleanNumber(raw.quantity, { max: L.maxQuantity, integer: true }) || undefined : undefined,
    purchaseDate: own(raw, 'purchaseDate') ? cleanDate(raw.purchaseDate) : undefined,
    store: own(raw, 'store') ? cleanText(raw.store, L.short) : undefined,
    link: own(raw, 'link') ? cleanLink(raw.link) : undefined,
    notes: own(raw, 'notes') ? cleanText(raw.notes, L.notes, { multiline: true }) : undefined,
    fields,
    createdAt: new Date().toISOString(),
  });
}

// Pulls the JSON out of an AI reply (code fences / text around it are allowed).
function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.search(/[[{]/);
  if (start < 0) return null;
  const end = Math.max(body.lastIndexOf('}'), body.lastIndexOf(']'));
  return end > start ? body.slice(start, end + 1) : null;
}

// Returns { ok: true, products, warnings } or { ok: false, error } where error is an i18n key suffix:
// 'empty' | 'tooLarge' | 'notJson' | 'noProducts' | 'tooMany'.
export function parseProductImport(text) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'empty' };
  if (text.length > L.importTextChars) return { ok: false, error: 'tooLarge' };
  const json = extractJson(text);
  if (!json) return { ok: false, error: 'notJson' };
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, error: 'notJson' };
  }
  let items;
  if (Array.isArray(data)) items = data;
  else if (data && typeof data === 'object' && own(data, 'products') && Array.isArray(data.products)) items = data.products;
  else if (data && typeof data === 'object') items = [data];
  else return { ok: false, error: 'noProducts' };
  if (items.length > L.importProducts) return { ok: false, error: 'tooMany' };

  const warnings = { unknownKeys: 0, skipped: 0, truncatedFields: false };
  const products = [];
  for (const item of items) {
    const p = sanitizeProduct(item, warnings);
    if (p) products.push(p);
    else warnings.skipped += 1;
  }
  if (!products.length) return { ok: false, error: 'noProducts' };
  return { ok: true, products, warnings };
}
