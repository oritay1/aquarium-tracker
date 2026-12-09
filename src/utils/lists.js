// Pure helpers for the per-profile history arrays. Used as mutators for mutateProfileList().

export function newId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

// Newest first. Array.prototype.sort is stable, so entries sharing a date keep their relative order.
export function sortByDateDesc(list) {
  return [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

// Insert a new entry at the top, or replace the existing entry with the same id in place.
export function upsertById(list, entry) {
  const exists = list.some((x) => x.id === entry.id);
  return exists ? list.map((x) => (x.id === entry.id ? entry : x)) : [entry, ...list];
}

export function removeById(list, id) {
  return list.filter((x) => x.id !== id);
}
