// Tests for the search logic, run against the real ../index.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { searchResources, getResource, normalize, MAX_LIMIT } from '../src/search.js';
import { loadIndex, LOCAL_INDEX_PATH } from '../src/data.js';

const { entries } = JSON.parse(readFileSync(LOCAL_INDEX_PATH, 'utf8'));
const ids = (r) => r.results.map((x) => x.id);

test('the real index loads and has entries', async () => {
  const { entries: loaded, source } = await loadIndex({});
  assert.equal(source, LOCAL_INDEX_PATH);
  assert.ok(loaded.length > 0);
  assert.equal(loaded.length, entries.length);
});

test('normalize unifies Arabic letter forms and case', () => {
  assert.equal(normalize('إلكترونيّة'), normalize('الكترونيه'));
  assert.equal(normalize('مستشفى'), 'مستشفي');
  assert.equal(normalize('JAIS'), 'jais');
});

test('English query finds a model by name', () => {
  const r = searchResources(entries, { query: 'jais' });
  assert.equal(ids(r)[0], 'jais');
});

test('Arabic query finds the ZATCA e-invoicing servers', () => {
  const r = searchResources(entries, { query: 'الفوترة الإلكترونية' });
  assert.ok(r.total >= 1);
  assert.ok(ids(r).some((id) => id.includes('zatca')), ids(r).join(','));
});

test('Arabic query works without hamza and with taa marbuta written as haa', () => {
  const a = searchResources(entries, { query: 'الفوترة الإلكترونية' });
  const b = searchResources(entries, { query: 'الفوتره الالكترونيه' });
  assert.deepEqual(ids(b), ids(a));
});

test('every query word must match', () => {
  const r = searchResources(entries, { query: 'jais xyznotaword' });
  assert.equal(r.total, 0);
});

test('type, region and official filters work', () => {
  const r = searchResources(entries, { type: 'mcp-server', region: 'sa', official: false, limit: MAX_LIMIT });
  assert.ok(r.total >= 1);
  for (const x of r.results) {
    const full = getResource(entries, x.id);
    assert.equal(full.type, 'mcp-server');
    assert.ok(full.regions.includes('SA'));
    assert.equal(full.official, false);
  }
});

test('limit has a default of 10 and a max of 50', () => {
  const all = searchResources(entries, { limit: 1000 });
  assert.ok(all.results.length <= MAX_LIMIT);
  assert.equal(all.results.length, Math.min(entries.length, MAX_LIMIT));
  assert.equal(searchResources(entries, {}).results.length, Math.min(entries.length, 10));
  assert.equal(searchResources(entries, { limit: 2 }).results.length, Math.min(entries.length, 2));
});

test('results are compact', () => {
  const [first] = searchResources(entries, { query: 'jais' }).results;
  assert.deepEqual(Object.keys(first).sort(), ['id', 'name', 'official', 'page', 'publisher', 'summary', 'type', 'url']);
  assert.ok(first.summary.en && first.summary.ar);
});

test('get_resource returns the full entry, or null when not found', () => {
  const e = getResource(entries, 'jais');
  assert.equal(e.id, 'jais');
  assert.ok(Array.isArray(e.regions));
  assert.equal(getResource(entries, 'no-such-entry'), null);
});
