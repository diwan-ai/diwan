// The MCP server: read-only tools over the Diwan index and the Agent-Ready Index scan.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TYPES, DEFAULT_LIMIT, MAX_LIMIT, searchResources, getResource } from './search.js';
import { UPDATE_KINDS, listUpdates, upcomingEvents, getCompany, getCountry, agentReadyScores } from './records.js';
import { scanLoader } from './scan.js';
import { entryPages } from './site.js';

export const VERSION = '0.2.0';

const json = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] });
const notFound = (text) => ({ isError: true, content: [{ type: 'text', text }] });
const READ_ONLY = { readOnlyHint: true, openWorldHint: false };
const limitInput = z.number().int().min(1).max(MAX_LIMIT).optional().describe(`How many results. Default ${DEFAULT_LIMIT}, max ${MAX_LIMIT}.`);

/**
 * createServer(index, options)
 * - index: the whole index.json object. An entries array also works (the v0.1 way).
 * - options.loadScan: async () => scan. Default: fetch the newest scan from GitHub once.
 * - options.now: a Date for "today" (tests).
 */
export function createServer(index, { loadScan = scanLoader(), now } = {}) {
  const data = Array.isArray(index) ? { entries: index } : index;
  const entries = data.entries ?? [];
  const server = new McpServer({ name: 'diwan', version: VERSION });

  // The scan is only needed by some tools. A failed load gives an error, not a crash.
  async function scanOrError() {
    try {
      return { scan: await loadScan() };
    } catch (err) {
      return { scan: null, scanError: err.message };
    }
  }

  server.registerTool(
    'search_resources',
    {
      title: 'Search Diwan',
      description:
        'Search the Diwan directory of Arabic and MENA AI resources (models, datasets, benchmarks, packages, skills, plugins, MCP servers, APIs, lists, guides). ' +
        'The query matches name, summary (English and Arabic), tags and publisher. Arabic and English both work. ' +
        'Returns short results with Diwan page links; use get_resource for the full entry.',
      inputSchema: {
        query: z.string().optional().describe('Words to search for, in Arabic or English. Leave empty to list entries.'),
        type: z.enum(TYPES).optional().describe('Only this resource type.'),
        region: z.string().optional().describe('Only this region code, for example SA, AE, EG, MENA or GLOBAL.'),
        official: z.boolean().optional().describe('true: only resources published by their owner. false: only community resources.'),
        limit: limitInput,
      },
      annotations: READ_ONLY,
    },
    async (args) => json(searchResources(entries, args)),
  );

  server.registerTool(
    'get_resource',
    {
      title: 'Get a Diwan entry',
      description: 'Get the full Diwan entry for one id (for example "jais"), with its Arabic and English page links.',
      inputSchema: { id: z.string().describe('The entry id, from search_resources.') },
      annotations: READ_ONLY,
    },
    async ({ id }) => {
      const entry = getResource(entries, id);
      if (!entry) return notFound(`Not found: there is no Diwan entry with id "${id}". Use search_resources to find ids.`);
      return json({ ...entry, page: entryPages(entry.id) });
    },
  );

  server.registerTool(
    'list_updates',
    {
      title: 'Latest Arabic and MENA AI updates',
      description:
        'List the latest updates about Arabic and MENA AI from Diwan: tool and model releases, company updates, events (with an "upcoming" flag) and communities. ' +
        'Newest first. Each item has its source link and its Diwan page (Arabic and English).',
      inputSchema: {
        kind: z.enum(UPDATE_KINDS).optional().describe('all (default), event, release, company-update or community.'),
        since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Only items on or after this date (YYYY-MM-DD).'),
        company: z.string().optional().describe('Only updates about this company: id or name, in Arabic or English (for example "salla" or "سلة").'),
        limit: limitInput,
      },
      annotations: READ_ONLY,
    },
    async (args) => {
      const { scan } = args.company ? await scanOrError() : { scan: null };
      return json(listUpdates(data, args, { now, scan }));
    },
  );

  server.registerTool(
    'upcoming_events',
    {
      title: 'Upcoming Arabic and MENA AI events',
      description:
        'Upcoming AI and agent events in the Arab world and MENA from Diwan (meetups, hackathons, workshops, conferences, webinars). ' +
        'Events that have not ended yet, soonest first, with Diwan page links.',
      inputSchema: {
        country: z.string().optional().describe('Country: ISO code (SA, AE, EG) or name in Arabic or English (for example "السعودية" or "Egypt").'),
        kind: z.string().optional().describe('Event kind, for example meetup, hackathon, workshop, conference or webinar.'),
        limit: limitInput,
      },
      annotations: READ_ONLY,
    },
    async (args) => json(upcomingEvents(data, args, { now })),
  );

  server.registerTool(
    'get_company',
    {
      title: 'Get a company profile',
      description:
        'Get one Arabic or MENA company or organisation from Diwan: its record, its directory entries, its latest updates and its Agent-Ready Index score ' +
        'with the missing items and the evidence link for every point. The name can be Arabic or English.',
      inputSchema: { company: z.string().describe('Company id or name, in Arabic or English (for example "salla", "Salla" or "سلة").') },
      annotations: READ_ONLY,
    },
    async ({ company }) => {
      const { scan, scanError } = await scanOrError();
      const result = getCompany(data, company, { now, scan, scanError });
      if (!result) return notFound(`Not found: there is no Diwan company matching "${company}".`);
      return json(result);
    },
  );

  server.registerTool(
    'get_country',
    {
      title: 'Get a country AI profile',
      description:
        'Get the AI profile of one of the 22 Arab League countries from Diwan: national AI strategy, AI authorities, laws, national models, open data, ' +
        'plus the companies, entries, events and communities in it. Facts only, each with a source link. Diwan gives no country score or ranking.',
      inputSchema: { country: z.string().describe('ISO code (sa, AE) or name in Arabic or English (for example "مصر" or "Morocco").') },
      annotations: READ_ONLY,
    },
    async ({ country }) => {
      const { scan } = await scanOrError();
      const result = getCountry(data, country, { now, scan });
      if (!result) return notFound(`Not found: Diwan has no country profile matching "${country}". Profiles cover the 22 Arab League members.`);
      return json(result);
    },
  );

  server.registerTool(
    'agent_ready_scores',
    {
      title: 'Agent-Ready Index scores',
      description:
        'Scores from the newest Agent-Ready Index scan: how ready Arabic and MENA companies are for AI agents (MCP server, API docs, OpenAPI, llms.txt, agent sign-in, Arabic). ' +
        'Best score first. Every point links to its public evidence.',
      inputSchema: {
        country: z.string().optional().describe('Country: ISO code or name in Arabic or English.'),
        sector: z.string().optional().describe('Sector, for example payments, e-commerce, fintech, telecom.'),
        min_score: z.number().min(0).max(100).optional().describe('Only scores at or above this (0 to 100).'),
        limit: limitInput,
      },
      annotations: READ_ONLY,
    },
    async (args) => {
      const { scan, scanError } = await scanOrError();
      if (!scan) return notFound(`Could not load the Agent-Ready scan: ${scanError}`);
      return json(agentReadyScores(data, scan, args));
    },
  );

  return server;
}
