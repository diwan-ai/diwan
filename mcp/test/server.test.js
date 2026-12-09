// Tests for the MCP tools, through an in-memory MCP client.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { loadIndex } from '../src/data.js';
import { createServer } from '../src/server.js';

async function connect() {
  const { entries } = await loadIndex({});
  const [a, b] = InMemoryTransport.createLinkedPair();
  const server = createServer(entries);
  const client = new Client({ name: 'test', version: '0.0.0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

test('the server lists the two tools', async () => {
  const client = await connect();
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ['get_resource', 'search_resources']);
  await client.close();
});

test('search_resources and get_resource work over MCP', async () => {
  const client = await connect();
  const s = await client.callTool({ name: 'search_resources', arguments: { query: 'نماذج', limit: 3 } });
  const body = JSON.parse(s.content[0].text);
  assert.ok(body.results.length >= 1 && body.results.length <= 3);

  const g = await client.callTool({ name: 'get_resource', arguments: { id: 'jais' } });
  assert.equal(JSON.parse(g.content[0].text).id, 'jais');

  const missing = await client.callTool({ name: 'get_resource', arguments: { id: 'nope' } });
  assert.equal(missing.isError, true);
  assert.match(missing.content[0].text, /Not found/);
  await client.close();
});
