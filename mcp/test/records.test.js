// Tests for updates, events, companies, countries and scores. Fixtures only, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listUpdates, upcomingEvents, getCompany, getCountry, agentReadyScores, findCountry, slugify } from '../src/records.js';
import { fetchLatestScan, scanLoader, SCAN_API, SCAN_RAW } from '../src/scan.js';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const index = fixture('index.json');
const scan = fixture('scan.json');
const now = new Date('2026-12-10T09:00:00Z');
const ids = (r) => r.results.map((x) => x.id);

test('list_updates: all kinds, newest first, with pages', () => {
  const r = listUpdates(index, {}, { now });
  assert.equal(r.total, 8);
  const dates = r.results.map((x) => x.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.equal(r.results[0].id, 'athens-workshop');
  const news = r.results.find((x) => x.id === 'salla-mcp-release');
  assert.deepEqual(news.page, {
    ar: 'https://diwan-ai.github.io/updates/salla-mcp-release/',
    en: 'https://diwan-ai.github.io/en/updates/salla-mcp-release/',
  });
  assert.equal(r.results.find((x) => x.id === 'riyadh-builders').page.ar, 'https://diwan-ai.github.io/communities/#c-riyadh-builders');
});

test('list_updates: kind, since, company and limit filters', () => {
  assert.deepEqual(ids(listUpdates(index, { kind: 'release' }, { now })), ['salla-mcp-release', 'old-release']);
  assert.deepEqual(ids(listUpdates(index, { kind: 'company-update' }, { now })), ['paymob-update']);
  assert.deepEqual(ids(listUpdates(index, { kind: 'community' }, { now })), ['riyadh-builders']);
  const events = listUpdates(index, { kind: 'event' }, { now }).results;
  assert.deepEqual(Object.fromEntries(events.map((e) => [e.id, e.upcoming])), {
    'athens-workshop': true,
    'riyadh-hackathon': true,
    'running-conf': true,
    'past-meetup': false,
  });
  assert.deepEqual(ids(listUpdates(index, { since: '2026-12-01', kind: 'release' }, { now })), ['salla-mcp-release']);
  // Arabic company name; the release is linked through its entry, the hackathon by its company field.
  assert.deepEqual(ids(listUpdates(index, { company: 'سلة' }, { now })), ['riyadh-hackathon', 'salla-mcp-release']);
  assert.equal(listUpdates(index, { limit: 2 }, { now }).results.length, 2);
  assert.match(listUpdates(index, { company: 'nobody' }, { now }).note, /No company/);
});

test('upcoming_events: not ended yet, soonest first, by country name or code', () => {
  assert.deepEqual(ids(upcomingEvents(index, {}, { now })), ['running-conf', 'riyadh-hackathon', 'athens-workshop']);
  assert.deepEqual(ids(upcomingEvents(index, { country: 'السعودية' }, { now })), ['riyadh-hackathon']);
  assert.deepEqual(ids(upcomingEvents(index, { country: 'ae' }, { now })), ['running-conf']);
  assert.deepEqual(ids(upcomingEvents(index, { country: 'GR' }, { now })), ['athens-workshop']);
  assert.deepEqual(ids(upcomingEvents(index, { kind: 'hackathon' }, { now })), ['riyadh-hackathon']);
  assert.equal(upcomingEvents(index, {}, { now }).results[0].page.en, 'https://diwan-ai.github.io/en/events/running-conf/');
  assert.match(upcomingEvents(index, { country: 'Atlantis' }, { now }).note, /No country/);
});

test('get_company: record, entries, updates and Agent-Ready score with missing items', () => {
  const c = getCompany(index, 'سلة', { now, scan });
  assert.equal(c.company.id, 'salla');
  assert.equal(c.company.page.ar, 'https://diwan-ai.github.io/company/salla/');
  assert.deepEqual(c.entries.map((e) => e.id), ['salla-merchant-mcp']);
  assert.equal(c.entries[0].page.en, 'https://diwan-ai.github.io/en/entry/salla-merchant-mcp/');
  assert.deepEqual(c.latest_updates.map((u) => u.id), ['riyadh-hackathon', 'salla-mcp-release']);
  assert.equal(c.agent_ready.score, 80);
  assert.equal(c.agent_ready.items[0].evidence, 'https://example.com/mcp');
  assert.deepEqual(c.agent_ready.missing.map((m) => m.id), ['openapi']);
  // Same company by id and English name; the entry with no company field is found by publisher.
  assert.equal(getCompany(index, 'SALLA', { now, scan }).company.id, 'salla');
  assert.deepEqual(getCompany(index, 'paymob', { now, scan }).entries.map((e) => e.id), ['paymob-docs']);
  assert.equal(getCompany(index, 'nobody', { now, scan }), null);
});

test('get_company: scanned organisations not in the list, no scan, and scan errors', () => {
  const tap = getCompany(index, 'Tap Payments', { now, scan });
  assert.equal(tap.company.id, 'tap-payments');
  assert.equal(tap.agent_ready.score, 35);
  assert.match(getCompany(index, 'salla', { now, scan: { orgs: [] } }).agent_ready.note, /not in the newest/);
  assert.match(getCompany(index, 'salla', { now, scanError: 'HTTP 403' }).agent_ready.error, /HTTP 403/);
});

test('get_country: profile and what is in it, never a ranking', () => {
  const r = getCountry(index, 'السعوديه', { now, scan });
  assert.equal(r.country.id, 'sa');
  assert.equal(r.country.page.en, 'https://diwan-ai.github.io/en/country/sa/');
  assert.deepEqual(r.companies.map((c) => c.id), ['salla']);
  assert.deepEqual(r.entries.map((e) => e.id), ['salla-merchant-mcp']);
  assert.deepEqual(r.events.map((e) => e.id), ['riyadh-hackathon', 'past-meetup']);
  assert.deepEqual(r.communities.map((c) => c.id), ['riyadh-builders']);
  assert.ok(!('score' in r.country) && !('rank' in r.country));
  assert.match(r.note, /no country score or ranking/);
  assert.equal(getCountry(index, 'Egypt', { now }).country.id, 'eg');
  assert.equal(getCountry(index, 'Narnia', { now }), null);
});

test('findCountry: code, Arabic with or without hamza and ال, part of the English name', () => {
  assert.equal(findCountry(index.countries, 'AE').id, 'ae');
  assert.equal(findCountry(index.countries, 'الامارات').id, 'ae');
  assert.equal(findCountry(index.countries, 'Emirates').id, 'ae');
  assert.equal(findCountry(index.countries, 'سعودية').id, 'sa');
  assert.equal(findCountry(index.countries, 'xx'), null);
});

test('agent_ready_scores: best first, filters, evidence and pages', () => {
  const all = agentReadyScores(index, scan, {});
  assert.deepEqual(all.results.map((r) => r.company), ['salla', 'paymob', 'tap-payments']);
  assert.equal(all.scan, '2026-12');
  assert.equal(all.results[0].page.ar, 'https://diwan-ai.github.io/company/salla/');
  assert.equal(all.results[0].items[0].evidence, 'https://example.com/mcp');
  assert.deepEqual(agentReadyScores(index, scan, { sector: 'ecommerce' }).results.map((r) => r.company), ['salla']);
  assert.deepEqual(agentReadyScores(index, scan, { sector: 'payments' }).results.map((r) => r.company), ['paymob', 'tap-payments']);
  assert.deepEqual(agentReadyScores(index, scan, { country: 'مصر' }).results.map((r) => r.company), ['paymob']);
  assert.deepEqual(agentReadyScores(index, scan, { country: 'KW' }).results.map((r) => r.company), ['tap-payments']);
  assert.deepEqual(agentReadyScores(index, scan, { min_score: 60 }).results.map((r) => r.company), ['salla', 'paymob']);
});

test('slugify matches the website rule', () => {
  assert.equal(slugify('Tap Payments'), 'tap-payments');
  assert.equal(slugify('e&'), 'e-and');
});

// A fake fetch: a map from URL to JSON body. Any other URL gets 404.
function fakeFetch(routes, calls = []) {
  return async (url) => {
    calls.push(url);
    if (url in routes) return { ok: true, status: 200, json: async () => routes[url] };
    return { ok: false, status: 404, json: async () => ({}) };
  };
}

test('scan: the newest file from the contents API', async () => {
  const routes = {
    [SCAN_API]: [
      { name: '2026-11.json', download_url: 'https://raw.example/2026-11.json' },
      { name: '2026-12.json', download_url: 'https://raw.example/2026-12.json' },
      { name: 'README.md', download_url: 'https://raw.example/README.md' },
    ],
    'https://raw.example/2026-12.json': scan,
  };
  const s = await fetchLatestScan({ env: {}, fetchFn: fakeFetch(routes), now });
  assert.equal(s.scan, '2026-12');
  assert.equal(s.source, 'https://raw.example/2026-12.json');
});

test('scan: falls back to raw month files when the API fails', async () => {
  const calls = [];
  const s = await fetchLatestScan({ env: {}, fetchFn: fakeFetch({ [`${SCAN_RAW}/2026-11.json`]: scan }, calls), now });
  assert.equal(s.source, `${SCAN_RAW}/2026-11.json`);
  assert.deepEqual(calls, [SCAN_API, `${SCAN_RAW}/2026-12.json`, `${SCAN_RAW}/2026-11.json`]);
});

test('scan: ARI_SCAN_URL file override, and the loader caches', async () => {
  const file = new URL('./fixtures/scan.json', import.meta.url).pathname;
  const calls = [];
  const load = scanLoader({ env: { ARI_SCAN_URL: file }, fetchFn: fakeFetch({}, calls) });
  const a = await load();
  const b = await load();
  assert.equal(a, b);
  assert.equal(a.orgs.length, 3);
  assert.equal(calls.length, 0);
});
