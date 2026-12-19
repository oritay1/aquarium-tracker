// Pure helpers for profile.products ("My Products"): costs, summaries, sorting, links to other lists.
// Product shape: see docs/data-model.md. All numbers may be missing; read with toPrice().
import { PRODUCT_CATEGORIES, PRODUCT_CATEGORY_KEYS, PRODUCT_STATUS_ORDER, CURRENCY } from '../config/products';
import { newId } from './lists';

// Number or null ('' / undefined / NaN / negative → null). 0 is a valid price (free item).
export function toPrice(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function hasPrice(p) {
  return toPrice(p.price) !== null;
}

// What the product cost in the end: purchase price minus the sale price when it was sold.
export function productNetCost(p) {
  const price = toPrice(p.price) ?? 0;
  const sale = p.status === 'sold' ? toPrice(p.salePrice) ?? 0 : 0;
  return price - sale;
}

export function formatMoney(value, lang) {
  return new Intl.NumberFormat(lang === 'he' ? 'he-IL' : 'en-US', {
    style: 'currency',
    currency: CURRENCY,
    // Whole amounts (and anything ≥ 1000) without agorot; otherwise 2 decimals.
    minimumFractionDigits: Number.isInteger(value || 0) || Math.abs(value) >= 1000 ? 0 : 2,
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
  }).format(value || 0);
}

export function summarizeExpenses(products = []) {
  let gross = 0;
  let recovered = 0;
  const byCategory = new Map();
  const byMonth = new Map();
  const missingPrice = [];
  for (const p of products) {
    if (!hasPrice(p)) missingPrice.push(p);
    const price = toPrice(p.price) ?? 0;
    const sale = p.status === 'sold' ? toPrice(p.salePrice) ?? 0 : 0;
    gross += price;
    recovered += sale;
    const cat = PRODUCT_CATEGORY_KEYS.includes(p.category) ? p.category : 'Other';
    byCategory.set(cat, (byCategory.get(cat) || 0) + price - sale);
    if (price > 0 && /^\d{4}-\d{2}/.test(p.purchaseDate || '')) {
      const month = p.purchaseDate.slice(0, 7);
      byMonth.set(month, (byMonth.get(month) || 0) + price);
    }
  }
  const total = gross - recovered;
  const categories = PRODUCT_CATEGORIES.filter((c) => (byCategory.get(c.key) || 0) > 0).map((c) => ({
    key: c.key,
    color: c.color,
    value: Math.round(byCategory.get(c.key) * 100) / 100,
    share: total > 0 ? byCategory.get(c.key) / total : 0,
  })).sort((a, b) => b.value - a.value);
  const months = [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, value]) => ({ month, value: Math.round(value * 100) / 100 }));
  return { total, gross, recovered, count: products.length, missingPrice, categories, months };
}

// In use first, then not in use, then sold/discarded; newest purchase first, then by name.
export function sortProducts(products = []) {
  return [...products].sort((a, b) =>
    (PRODUCT_STATUS_ORDER[a.status] ?? 0) - (PRODUCT_STATUS_ORDER[b.status] ?? 0)
    || (b.purchaseDate || '').localeCompare(a.purchaseDate || '')
    || (a.name || '').localeCompare(b.name || ''));
}

// Removes empty optional values so that no '' / undefined / NaN reaches Firestore.
export function compactProduct(p) {
  const out = {};
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out;
}

export function findLinkedProduct(products = [], type, id) {
  return products.find((p) => p.source?.type === type && p.source?.id === id) || null;
}

const field = (label, value) => (value === '' || value === undefined || value === null ? null : { id: newId('pf'), label, value: String(value) });

// Builders for "Add to my products" from other lists. Labels in the UI language; no price (unknown).
export function productFromLight(light, t) {
  return compactProduct({
    id: newId('pr'),
    name: light.name || t.lighting,
    category: 'Lighting',
    status: light.active === false ? 'notInUse' : 'inUse',
    quantity: Number(light.quantity) > 1 ? Number(light.quantity) : undefined,
    fields: [
      field(t.watts, light.watts),
      field(t.lumens, light.lumens),
      field(t.kelvin, light.kelvin),
      field(t.ipRating, light.ipRating),
      field(t.lifespan, light.lifespanHours),
    ].filter(Boolean),
    source: { type: 'light', id: light.id },
    createdAt: new Date().toISOString(),
  });
}

export function productFromPlant(plant, t) {
  return compactProduct({
    id: newId('pr'),
    name: plant.name,
    category: 'Plants',
    status: 'inUse',
    notes: plant.notes,
    fields: [field(t.productFieldPlacement, t.placements[plant.placement] || plant.placement)].filter(Boolean),
    source: { type: 'plant', id: plant.id },
    createdAt: new Date().toISOString(),
  });
}

export function productFromLivestock(animal, t) {
  return compactProduct({
    id: newId('pr'),
    name: animal.name,
    category: 'Livestock',
    status: 'inUse',
    quantity: Number(animal.quantity) || 1,
    notes: animal.notes,
    fields: [field(t.productFieldKind, t.livestockCategories[animal.category] || animal.category)].filter(Boolean),
    source: { type: 'livestock', id: animal.id },
    createdAt: new Date().toISOString(),
  });
}

// Mutator: add `product` unless a product linked to the same source already exists (idempotent).
export function addLinkedProduct(product) {
  return (list) => (product.source && findLinkedProduct(list, product.source.type, product.source.id) ? list : [product, ...list]);
}
