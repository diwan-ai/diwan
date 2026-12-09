// The MCP server: two read-only tools over the Diwan entries.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TYPES, DEFAULT_LIMIT, MAX_LIMIT, searchResources, getResource } from './search.js';

const json = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] });

export function createServer(entries) {
  const server = new McpServer({ name: 'diwan', version: '0.1.0' });

  server.registerTool(
    'search_resources',
    {
      title: 'Search Diwan',
      description:
        'Search the Diwan directory of Arabic and MENA AI resources (models, datasets, benchmarks, packages, skills, plugins, MCP servers, APIs, lists). ' +
        'The query matches name, summary (English and Arabic), tags and publisher. Arabic and English both work. ' +
        'Returns short results; use get_resource for the full entry.',
      inputSchema: {
        query: z.string().optional().describe('Words to search for, in Arabic or English. Leave empty to list entries.'),
        type: z.enum(TYPES).optional().describe('Only this resource type.'),
        region: z.string().optional().describe('Only this region code, for example SA, AE, EG, MENA or GLOBAL.'),
        official: z.boolean().optional().describe('true: only resources published by their owner. false: only community resources.'),
        limit: z.number().int().min(1).max(MAX_LIMIT).optional().describe(`How many results. Default ${DEFAULT_LIMIT}, max ${MAX_LIMIT}.`),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args) => json(searchResources(entries, args)),
  );

  server.registerTool(
    'get_resource',
    {
      title: 'Get a Diwan entry',
      description: 'Get the full Diwan entry for one id (for example "jais").',
      inputSchema: { id: z.string().describe('The entry id, from search_resources.') },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const entry = getResource(entries, id);
      if (!entry) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Not found: there is no Diwan entry with id "${id}". Use search_resources to find ids.` }],
        };
      }
      return json(entry);
    },
  );

  return server;
}
