// Shared hardening helpers for data pasted by the user (AI replies). Used by utils/productImport.js and
// utils/waterTestImport.js. Treat every input as hostile: JSON.parse only (never eval / Function /
// innerHTML), size caps before parsing, own-property reads only, control / bidi characters stripped.
import { parseLocalDate } from './calculations';

export const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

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

// Strict local YYYY-MM-DD between 1990 and 2100; impossible dates (2026-02-31) are rejected.
export function cleanDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const d = parseLocalDate(value);
  if (!d || d.getFullYear() < 1990 || d.getFullYear() > 2100) return undefined;
  const [y, m, day] = value.split('-').map(Number);
  return d.getFullYear() === y && d.getMonth() + 1 === m && d.getDate() === day ? value : undefined;
}

// Pulls the JSON out of an AI reply (code fences / text around it are allowed).
export function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.search(/[[{]/);
  if (start < 0) return null;
  const end = Math.max(body.lastIndexOf('}'), body.lastIndexOf(']'));
  return end > start ? body.slice(start, end + 1) : null;
}

// Size-capped extract + JSON.parse. Returns { ok: true, data } or { ok: false, error }.
export function parseJsonReply(text, maxChars) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'empty' };
  if (text.length > maxChars) return { ok: false, error: 'tooLarge' };
  const json = extractJson(text);
  if (!json) return { ok: false, error: 'notJson' };
  try {
    return { ok: true, data: JSON.parse(json) };
  } catch {
    return { ok: false, error: 'notJson' };
  }
}

// Top-level list from an array, { [listKey]: [...] } or a single object.
export function listFrom(data, listKey) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') return own(data, listKey) && Array.isArray(data[listKey]) ? data[listKey] : [data];
  return null;
}
