// Search logic for the Diwan directory. Pure functions, no I/O.
import { entryPages } from './site.js';

export const TYPES = ['model', 'dataset', 'benchmark', 'package', 'skill', 'plugin', 'mcp-server', 'api', 'list', 'guide'];
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

// Make text easy to compare.
// - lower case
// - remove Arabic marks (tashkeel) and the long dash (tatweel)
// - one form for alef (أ إ آ ٱ -> ا), taa marbuta (ة -> ه) and yaa (ى -> ي)
export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

// Split a query into words. Drop empty parts.
function terms(query) {
  return normalize(query)
    .split(/[\s,،؛;:!?؟()"'«»]+/u)
    .filter(Boolean);
}

// Ways one word can match. The Arabic word "ال" (the) at the start is optional.
function variants(term) {
  const out = [term];
  if (term.startsWith('ال') && term.length > 3) out.push(term.slice(2));
  return out;
}

// Score one entry for the query words. 0 means "no match".
// Every word must match somewhere. A match in the name or id counts more.
function score(entry, words) {
  const fields = {
    name: normalize(`${entry.name} ${entry.id}`),
    tags: normalize((entry.tags ?? []).join(' ')),
    publisher: normalize(entry.publisher),
    summary: normalize(`${entry.summary?.en ?? ''} ${entry.summary?.ar ?? ''}`),
  };
  const weight = { name: 5, tags: 3, publisher: 3, summary: 1 };
  let total = 0;
  for (const word of words) {
    let best = 0;
    for (const v of variants(word)) {
      for (const [field, text] of Object.entries(fields)) {
        if (text.includes(v)) best = Math.max(best, weight[field]);
      }
    }
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

// The short form of an entry that search returns.
export function compact(entry) {
  return {
    id: entry.id,
    type: entry.type,
    name: entry.name,
    summary: { en: entry.summary?.en, ar: entry.summary?.ar },
    url: entry.url,
    publisher: entry.publisher,
    official: entry.official,
    page: entryPages(entry.id),
  };
}

// Search the entries. All inputs are optional.
export function searchResources(entries, { query, type, region, official, limit } = {}) {
  const max = Math.min(Math.max(Math.trunc(limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT);
  const words = query ? terms(query) : [];
  const wantRegion = region ? String(region).toUpperCase() : null;

  const hits = [];
  entries.forEach((entry, order) => {
    if (type && entry.type !== type) return;
    if (wantRegion && !(entry.regions ?? []).includes(wantRegion)) return;
    if (typeof official === 'boolean' && entry.official !== official) return;
    const s = words.length ? score(entry, words) : 1;
    if (s > 0) hits.push({ entry, s, order });
  });

  // Best score first. Same score: keep the index order (type, then name).
  hits.sort((a, b) => b.s - a.s || a.order - b.order);
  return { total: hits.length, results: hits.slice(0, max).map((h) => compact(h.entry)) };
}

// Find one entry by id. Returns null when there is no such entry.
export function getResource(entries, id) {
  const want = String(id ?? '').trim().toLowerCase();
  return entries.find((e) => e.id === want) ?? null;
}
