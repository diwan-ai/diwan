// Tests for the MCP tools, through an in-memory MCP client. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { loadIndex } from '../src/data.js';
import { createServer } from '../src/server.js';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const now = new Date('2026-12-10T09:00:00Z');
const noNetwork = async () => {
  throw new Error('no network in tests');
};

async function connect(index, options = {}) {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const server = createServer(index, { loadScan: noNetwork, now, ...options });
  const client = new Client({ name: 'test', version: '0.0.0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}
const body = (res) => JSON.parse(res.content[0].text);

test('the server lists all tools', async () => {
  const client = await connect(fixture('index.json'));
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), [
    'agent_ready_scores',
    'get_company',
    'get_country',
    'get_resource',
    'list_updates',
    'search_resources',
    'upcoming_events',
  ]);
  for (const t of tools) assert.equal(t.annotations.readOnlyHint, true);
  await client.close();
});

test('v0.1 style: createServer(entries) still works for search_resources and get_resource', async () => {
  const { entries } = await loadIndex({});
  const client = await connect(entries);
  const s = await client.callTool({ name: 'search_resources', arguments: { query: 'نماذج', limit: 3 } });
  const found = body(s);
  assert.ok(found.results.length >= 1 && found.results.length <= 3);
  assert.match(found.results[0].page.ar, /^https:\/\/diwan-ai\.github\.io\/entry\//);

  const g = await client.callTool({ name: 'get_resource', arguments: { id: 'jais' } });
  assert.equal(body(g).id, 'jais');
  assert.equal(body(g).page.en, 'https://diwan-ai.github.io/en/entry/jais/');

  const missing = await client.callTool({ name: 'get_resource', arguments: { id: 'nope' } });
  assert.equal(missing.isError, true);
  assert.match(missing.content[0].text, /Not found/);
  await client.close();
});

test('list_updates and upcoming_events over MCP', async () => {
  const client = await connect(fixture('index.json'));
  const u = body(await client.callTool({ name: 'list_updates', arguments: { kind: 'release', limit: 1 } }));
  assert.equal(u.total, 2);
  assert.equal(u.results[0].id, 'salla-mcp-release');
  const e = body(await client.callTool({ name: 'upcoming_events', arguments: { country: 'السعودية' } }));
  assert.deepEqual(e.results.map((x) => x.id), ['riyadh-hackathon']);
  await client.close();
});

test('get_company, get_country and agent_ready_scores over MCP with a scan', async () => {
  const scan = fixture('scan.json');
  const client = await connect(fixture('index.json'), { loadScan: async () => scan });
  const c = body(await client.callTool({ name: 'get_company', arguments: { company: 'سلة' } }));
  assert.equal(c.agent_ready.score, 80);
  const k = body(await client.callTool({ name: 'get_country', arguments: { country: 'Saudi Arabia' } }));
  assert.equal(k.country.id, 'sa');
  const s = body(await client.callTool({ name: 'agent_ready_scores', arguments: { min_score: 50 } }));
  assert.deepEqual(s.results.map((r) => r.company), ['salla', 'paymob']);

  const none = await client.callTool({ name: 'get_company', arguments: { company: 'nobody' } });
  assert.equal(none.isError, true);
  const noCountry = await client.callTool({ name: 'get_country', arguments: { country: 'Narnia' } });
  assert.equal(noCountry.isError, true);
  await client.close();
});

test('when the scan cannot load: get_company still works, agent_ready_scores gives a clear error', async () => {
  const client = await connect(fixture('index.json'));
  const c = body(await client.callTool({ name: 'get_company', arguments: { company: 'salla' } }));
  assert.equal(c.company.id, 'salla');
  assert.match(c.agent_ready.error, /no network/);
  const s = await client.callTool({ name: 'agent_ready_scores', arguments: {} });
  assert.equal(s.isError, true);
  assert.match(s.content[0].text, /Could not load/);
  await client.close();
});
