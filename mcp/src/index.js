#!/usr/bin/env node
// Start the Diwan MCP server on stdio.
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadIndex } from './data.js';
import { createServer } from './server.js';

try {
  const { entries, index, source } = await loadIndex();
  const server = createServer(index);
  await server.connect(new StdioServerTransport());
  // stdout is for MCP messages only. Logs go to stderr.
  console.error(`diwan-mcp: ${entries.length} entries from ${source}`);
} catch (err) {
  console.error(`diwan-mcp: ${err.message}`);
  process.exit(1);
}
