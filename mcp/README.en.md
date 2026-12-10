<p align="center">

[![npm @diwan-ai/mcp](https://img.shields.io/npm/v/%40diwan-ai%2Fmcp?label=npm%20%40diwan-ai%2Fmcp)](https://www.npmjs.com/package/@diwan-ai/mcp)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.diwan--ai%2Fdiwan-6f42c1)](https://registry.modelcontextprotocol.io/v0/servers?search=diwan)
[![check](https://github.com/diwan-ai/diwan/actions/workflows/check.yml/badge.svg)](https://github.com/diwan-ai/diwan/actions/workflows/check.yml)
[![code: MIT](https://img.shields.io/badge/code-MIT-blue)](https://github.com/diwan-ai/diwan/blob/main/LICENSE)
[![entries](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdiwan-ai%2Fdiwan%2Fmain%2Findex.json&query=%24.count&label=entries&color=c9a227)](https://diwan-ai.github.io)

</p>

# Diwan MCP server

[العربية](README.md)

A small MCP server for the [Diwan](https://github.com/diwan-ai/diwan/blob/main/README.en.md) directory. MCP (Model Context Protocol) is a standard way for AI agents to use tools.
With this server, an agent can search Diwan for Arabic and MENA AI resources: models, datasets, benchmarks, packages, skills, plugins, MCP servers, APIs and lists.

The server is read-only. It never changes the directory.

## Tools

### `search_resources`

Search the directory. All inputs are optional.

| Input | Type | What it does |
|---|---|---|
| `query` | text | Words to find, in Arabic or English. It looks in the name, the summary (English and Arabic), the tags and the publisher. Case does not matter. |
| `type` | one of `model`, `dataset`, `benchmark`, `package`, `skill`, `plugin`, `mcp-server`, `api`, `list` | Only this type. |
| `region` | text | Only this region code, for example `SA`, `AE`, `EG`, `MENA`, `GLOBAL`. |
| `official` | true / false | `true`: only resources published by their owner. `false`: only community resources. |
| `limit` | number | How many results. Default 10, max 50. |

Every word in the query must match. A match in the name counts more than a match in the summary.
Arabic text is made simple before the search: the alef forms (أ إ آ) count as ا, ة counts as ه, and ى counts as ي. Arabic marks (tashkeel) are ignored.

It returns `total` and a short list of `results`. Each result has `id`, `type`, `name`, `summary` (`en` and `ar`), `url`, `publisher` and `official`.

### `get_resource`

Get the full entry for one `id` (for example `jais`). If there is no entry with that id, the tool returns a clear "Not found" error.

## Run it

### Quick start with npm (no clone)

The package `@diwan-ai/mcp` on npm reads the public index from GitHub. You only need Node.js 20 or newer:

```sh
claude mcp add diwan -- npx -y @diwan-ai/mcp
```

```json
{
  "mcpServers": {
    "diwan": { "command": "npx", "args": ["-y", "@diwan-ai/mcp"] }
  }
}
```

### From a clone of the repo

You need Node.js 20 or newer. Run it from a clone of the repo:

```sh
git clone https://github.com/diwan-ai/diwan.git
cd diwan/mcp
npm install
```

### Claude Code

```sh
claude mcp add diwan -- node /path/to/diwan/mcp/src/index.js
```

### Other MCP clients (JSON)

```json
{
  "mcpServers": {
    "diwan": {
      "command": "node",
      "args": ["/path/to/diwan/mcp/src/index.js"]
    }
  }
}
```

Change `/path/to/diwan` to the folder of your clone.

## Where the data comes from

The server reads the Diwan index (`index.json`) once, when it starts. It looks in this order:

1. The `DIWAN_INDEX_URL` environment variable: a `https://` URL or a file path.
2. `../index.json`: the file next to this folder, when you run from a clone.
3. The public file: `https://raw.githubusercontent.com/diwan-ai/diwan/main/index.json`.

To get new entries in a clone, run `git pull` and then `npm run build` in the `diwan` folder. Then start the server again.

## Tests

```sh
npm test
```

The tests use the real `../index.json`.

## License

Code: MIT. Data: CC0. See the [repo README](https://github.com/diwan-ai/diwan/blob/main/README.en.md).
