// Logic for updates, events, companies, countries and Agent-Ready scores.
// Pure functions, no I/O. The scan (scores) is passed in by the caller.
import { normalize, compact, DEFAULT_LIMIT, MAX_LIMIT } from './search.js';
import { companyPages, countryPages, eventPages, newsPages, communityPages, indexPages } from './site.js';

export const UPDATE_KINDS = ['all', 'event', 'release', 'company-update', 'community'];

const arr = (x) => (Array.isArray(x) ? x : []);
const clampLimit = (limit) => Math.min(Math.max(Math.trunc(limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT);
const today = (now) => (now ?? new Date()).toISOString().slice(0, 10);
const both = (x) => ({ ar: x?.ar || x?.en || '', en: x?.en || x?.ar || '' });

/** A simple id from a name: "Tap Payments" -> "tap-payments", "e&" -> "e-and". Same rule as the website. */
export function slugify(name) {
  return String(name ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Compare two names. Arabic letter forms, case and the Arabic "ال" (the) at the start do not matter.
function key(text) {
  return normalize(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .map((w) => (w.startsWith('ال') && w.length > 3 ? w.slice(2) : w))
    .join(' ');
}
const sameName = (a, b) => Boolean(a) && Boolean(b) && key(a) === key(b);
// Sectors: "e-commerce" and "ecommerce" are the same.
const sectorKey = (s) => normalize(s).replace(/[^\p{L}\p{N}]+/gu, '');

// ---------- Companies ----------

/**
 * All companies: the index list, plus organisations in the scan that are not in the list
 * (the website does the same, so every one has a page).
 */
export function allCompanies(index, scan) {
  const list = arr(index.companies).filter((c) => c && c.id);
  const out = list.map((c) => ({ ...c, name: both(c.name) }));
  for (const org of arr(scan?.orgs)) {
    if (!findCompanyByName(out, org.name)) {
      out.push({ id: slugify(org.name), name: { ar: org.name, en: org.name }, website: org.website, country: org.country, sector: org.sector });
    }
  }
  return out;
}

function findCompanyByName(companies, name) {
  if (!name) return null;
  const slug = slugify(name);
  return companies.find((c) => (slug && c.id === slug) || sameName(c.name?.en, name) || sameName(c.name?.ar, name)) ?? null;
}

/** Find one company by id or by name (Arabic or English). */
export function findCompany(companies, query) {
  const q = String(query ?? '').trim();
  if (!q) return null;
  const byId = companies.find((c) => c.id === q.toLowerCase());
  return byId ?? findCompanyByName(companies, q);
}

/** The company id of an entry: its `company` field, else a company with the publisher's name. */
function entryCompanyId(entry, companies) {
  if (entry.company) return entry.company;
  return findCompanyByName(companies, entry.publisher)?.id ?? null;
}

const companyCard = (c) => ({ id: c.id, name: c.name, country: c.country ?? null, sector: c.sector ?? null, website: c.website ?? null, page: companyPages(c.id) });

// ---------- Updates (news, events, communities in one list) ----------

function updateItems(index, now) {
  const day = today(now);
  const u = index.updates ?? {};
  const news = arr(u.news).map((n) => ({
    kind: n.kind,
    id: n.id,
    title: both(n.title),
    date: n.date,
    summary: both(n.summary),
    url: n.url,
    company: n.company ?? null,
    entry: n.entry ?? null,
    ...(n.version ? { version: n.version } : {}),
    page: newsPages(n.id),
  }));
  const events = arr(u.events).map((e) => ({
    kind: 'event',
    event_kind: e.kind,
    id: e.id,
    title: both(e.title),
    date: e.starts,
    starts: e.starts,
    ends: e.ends ?? null,
    upcoming: (e.ends || e.starts) >= day,
    attendance: e.attendance ?? null,
    city: e.city ?? null,
    country: e.country ?? null,
    organizer: e.organizer ?? null,
    summary: both(e.summary),
    url: e.url,
    company: e.company ?? null,
    community: e.community ?? null,
    page: eventPages(e.id),
  }));
  const communities = arr(u.communities).map((c) => ({
    kind: 'community',
    community_kind: c.kind,
    id: c.id,
    title: both(c.name),
    date: c.activity_date ?? null,
    cities: arr(c.cities),
    countries: arr(c.countries),
    languages: arr(c.languages),
    status: c.status ?? null,
    summary: both(c.summary),
    url: c.url,
    page: communityPages(c.id),
  }));
  return { news, events, communities };
}

// Does an update belong to this company? Its own `company` field, or the company of its entry.
function updateOfCompany(item, companyId, entryCompany) {
  if (item.company === companyId) return true;
  return Boolean(item.entry) && entryCompany.get(item.entry) === companyId;
}

function entryCompanyMap(index, companies) {
  return new Map(arr(index.entries).map((e) => [e.id, entryCompanyId(e, companies)]));
}

const newestFirst = (a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || a.id.localeCompare(b.id);

/** list_updates: newest first. kind: all | event | release | company-update | community. */
export function listUpdates(index, { kind = 'all', since, company, limit } = {}, { now, scan } = {}) {
  const { news, events, communities } = updateItems(index, now);
  let items = kind === 'event' ? events : kind === 'community' ? communities : kind === 'all' ? [...news, ...events, ...communities] : news.filter((n) => n.kind === kind);
  if (since) items = items.filter((x) => x.date && x.date >= since);
  if (company) {
    const companies = allCompanies(index, scan);
    const c = findCompany(companies, company);
    if (!c) return { total: 0, results: [], note: `No company matches "${company}".` };
    const map = entryCompanyMap(index, companies);
    items = items.filter((x) => updateOfCompany(x, c.id, map));
  }
  items.sort(newestFirst);
  return { total: items.length, results: items.slice(0, clampLimit(limit)) };
}

// ---------- Countries ----------

/** Find a country by ISO code (sa, SA) or by name in Arabic or English. */
export function findCountry(countries, query) {
  const q = String(query ?? '').trim();
  if (!q) return null;
  const list = arr(countries);
  const byId = list.find((c) => c.id === q.toLowerCase());
  if (byId) return byId;
  const exact = list.find((c) => sameName(c.name?.ar, q) || sameName(c.name?.en, q));
  if (exact) return exact;
  // A part of the name, for example "Saudi" or "Emirates".
  const k = key(q);
  if (k.length < 3) return null;
  return list.find((c) => key(c.name?.en).includes(k) || key(c.name?.ar).includes(k)) ?? null;
}

// A country filter value -> an upper case ISO code. Works for codes outside the 22 profiles too (for example GR).
function countryCode(index, value) {
  if (!value) return null;
  const c = findCountry(index.countries, value);
  if (c) return c.id.toUpperCase();
  const v = String(value).trim();
  return /^[a-z]{2}$/i.test(v) ? v.toUpperCase() : undefined;
}

/** upcoming_events: events that have not ended, soonest first. */
export function upcomingEvents(index, { country, kind, limit } = {}, { now } = {}) {
  const code = countryCode(index, country);
  if (code === undefined) return { total: 0, results: [], note: `No country matches "${country}".` };
  let items = updateItems(index, now).events.filter((e) => e.upcoming);
  if (code) items = items.filter((e) => String(e.country ?? '').toUpperCase() === code);
  if (kind) items = items.filter((e) => e.event_kind === kind);
  items.sort((a, b) => a.starts.localeCompare(b.starts) || a.id.localeCompare(b.id));
  return { total: items.length, results: items.slice(0, clampLimit(limit)) };
}

/** get_country: the profile, plus the companies, entries, events and communities in it. No ranking. */
export function getCountry(index, query, { now, scan } = {}) {
  const c = findCountry(index.countries, query);
  if (!c) return null;
  const code = c.id.toUpperCase();
  const companies = allCompanies(index, scan);
  const local = companies.filter((x) => String(x.country ?? '').toUpperCase() === code);
  const localIds = new Set(local.map((x) => x.id));
  const entries = arr(index.entries).filter((e) => arr(e.regions).includes(code) || localIds.has(entryCompanyId(e, companies)));
  const { events, communities } = updateItems(index, now);
  return {
    country: { ...c, page: countryPages(c.id) },
    companies: local.map(companyCard).sort((a, b) => a.name.en.localeCompare(b.name.en)),
    entries: entries.map(compact),
    events: events.filter((e) => String(e.country ?? '').toUpperCase() === code).sort(newestFirst),
    communities: communities.filter((x) => x.countries.map((y) => String(y).toUpperCase()).includes(code)),
    note: 'Diwan gives no country score or ranking. For company scores in this country use agent_ready_scores.',
  };
}

// ---------- Agent-Ready scores ----------

function scoreRecord(org, scan, companies) {
  const c = findCompanyByName(companies, org.name);
  const items = arr(org.items).map((i) => ({ id: i.id, points: i.points, max: i.max, status: i.status, evidence: i.evidence ?? null, note: i.note ?? null }));
  return {
    name: org.name,
    company: c?.id ?? slugify(org.name),
    country: org.country ?? null,
    sector: org.sector ?? null,
    status: org.status ?? null,
    score: org.score,
    level: org.level ?? null,
    developer_portal: org.developer_portal ?? null,
    items,
    missing: items.filter((i) => i.points < i.max).map((i) => ({ id: i.id, points: i.points, max: i.max, note: i.note })),
    ...(org.note ? { note: org.note } : {}),
    scan: scan.scan ?? null,
    scan_date: scan.date ?? null,
    method_version: scan.method_version ?? null,
    page: companyPages(c?.id ?? slugify(org.name)),
  };
}

/** agent_ready_scores: the newest scan, best score first, each point with its evidence link. */
export function agentReadyScores(index, scan, { country, sector, min_score, limit } = {}) {
  const companies = allCompanies(index, scan);
  const code = countryCode(index, country);
  if (code === undefined) return { total: 0, results: [], note: `No country matches "${country}".` };
  let orgs = arr(scan?.orgs).filter((o) => Number.isFinite(Number(o.score)));
  if (code) orgs = orgs.filter((o) => String(o.country ?? '').toUpperCase() === code);
  if (sector) {
    const want = sectorKey(sector);
    orgs = orgs.filter((o) => sectorKey(o.sector) === want || sectorKey(findCompanyByName(companies, o.name)?.sector) === want);
  }
  if (typeof min_score === 'number') orgs = orgs.filter((o) => o.score >= min_score);
  const results = orgs.map((o) => scoreRecord(o, scan, companies)).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return {
    scan: scan?.scan ?? null,
    scan_date: scan?.date ?? null,
    method_version: scan?.method_version ?? null,
    method: 'https://github.com/diwan-ai/agent-ready-index/blob/main/METHOD.en.md',
    page: indexPages(),
    total: results.length,
    results: results.slice(0, limit ? clampLimit(limit) : MAX_LIMIT),
  };
}

/** get_company: the record, its entries, its latest updates and its Agent-Ready score. */
export function getCompany(index, query, { now, scan, scanError } = {}) {
  const companies = allCompanies(index, scan);
  const c = findCompany(companies, query);
  if (!c) return null;
  const map = entryCompanyMap(index, companies);
  const entries = arr(index.entries).filter((e) => map.get(e.id) === c.id);
  const { news, events } = updateItems(index, now);
  const updates = [...news, ...events].filter((x) => updateOfCompany(x, c.id, map)).sort(newestFirst).slice(0, 5);
  const org = arr(scan?.orgs).find((o) => findCompanyByName([c], o.name));
  let agentReady;
  if (org) agentReady = scoreRecord(org, scan, companies);
  else if (scanError) agentReady = { error: `Could not load the Agent-Ready scan: ${scanError}` };
  else agentReady = { note: 'This company is not in the newest Agent-Ready Index scan.', page: indexPages() };
  return {
    company: { ...companyCard(c), github: c.github ?? null, huggingface: c.huggingface ?? null },
    entries: entries.map(compact),
    latest_updates: updates,
    agent_ready: agentReady,
  };
}
