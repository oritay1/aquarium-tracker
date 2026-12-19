// Secure parser for product JSON pasted by the user (typically produced by an AI from the fixed prompt
// in config/aiPrompt.js). Treat the input as hostile:
//   - size-capped BEFORE parsing; JSON.parse only (never eval / Function / innerHTML);
//   - only whitelisted keys are copied into fresh objects (unknown keys, "__proto__", "constructor"
//     etc. are never read into anything), so prototype pollution is impossible;
//   - every value is type-checked, length-capped and stripped of control / bidi-override characters;
//   - enums fall back to safe defaults, numbers are range-checked, dates validated, links http(s) only;
//   - nothing is written here: the result is shown for review and saved by the caller.
import { PRODUCT_CATEGORY_KEYS, PRODUCT_STATUSES, PRODUCT_LIMITS as L } from '../config/products';
import { own, cleanText, cleanDate, parseJsonReply, listFrom } from './importSafety';
import { newId } from './lists';
import { compactProduct } from './products';

export { cleanText };

const ALLOWED_KEYS = new Set([
  'name', 'brand', 'model', 'category', 'status', 'price', 'salePrice', 'quantity',
  'purchaseDate', 'store', 'link', 'notes', 'fields',
]);

function cleanNumber(value, { max, integer = false }) {
  let n = value;
  if (typeof n === 'string') n = Number(n.replace(/[₪$€,\s]|ILS|NIS|ש"ח|ש״ח/gi, ''));
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > max) return undefined;
  return integer ? Math.round(n) : Math.round(n * 100) / 100;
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

// Returns { ok: true, products, warnings } or { ok: false, error } where error is an i18n key suffix:
// 'empty' | 'tooLarge' | 'notJson' | 'noProducts' | 'tooMany'.
export function parseProductImport(text) {
  const parsed = parseJsonReply(text, L.importTextChars);
  if (!parsed.ok) return parsed;
  const items = listFrom(parsed.data, 'products');
  if (!items) return { ok: false, error: 'noProducts' };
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
