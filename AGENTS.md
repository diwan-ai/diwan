# AGENTS.md: Diwan directory

This file is for AI coding agents (and people) who work in this repo.

## What this repo is

Diwan (ديوان) is an open-source community project: the open record of Arabic and MENA AI (models, datasets, benchmarks, packages, agent skills, plugins and MCP servers), plus the Agent-Ready Index, a monthly public score of how ready MENA companies and governments are for AI agents. Data is CC0, code is MIT.

This repo holds the directory. Each resource is one YAML file. A build script turns them into a catalog, `index.json` and `llms.txt`. The repo also has a small read-only MCP server (MCP = Model Context Protocol, a standard way for AI agents to use tools).

- Org: https://github.com/diwan-ai
- Website (coming): https://diwan-ai.github.io
- Agent-Ready Index: https://github.com/diwan-ai/agent-ready-index

## Folder layout

| Path | What it is |
|---|---|
| `entries/<type>/<id>.yaml` | The data. One file per resource. Types: `model`, `dataset`, `benchmark`, `package`, `skill`, `plugin`, `mcp-server`, `api`, `list`. |
| `schema/entry.schema.json` | The JSON Schema every entry must pass. |
| `companies/<id>.yaml` | One file per company, lab, university or public body that publishes entries or is in the Agent-Ready Index. Follows `schema/company.schema.json`. |
| `taxonomy.json` | The fixed lists of ids for `audience`, `industries`, `tasks` and `works_with`. Change by pull request only. |
| `scripts/build.mjs` | Checks every entry and writes the generated files. |
| `CATALOG.md`, `CATALOG.en.md` | Generated catalog (Arabic, English). |
| `index.json` | Generated. All entries, all companies and the taxonomy lists as JSON, for tools and agents. |
| `llms.txt` | Generated. A short list for AI agents. |
| `mcp/` | The MCP server (`search_resources`, `get_resource`). Read-only. |
| `README.md`, `CONTRIBUTING.md` | Arabic docs. The `.en.md` files are the English versions. |
| `LICENSE` (MIT, code), `LICENSE-DATA` (CC0, data) | Licences. |

## Build and test

You need Node.js 20 or newer.

```sh
npm install
npm run build    # check all entries and write CATALOG*.md, index.json, llms.txt
npm run check    # check only; fails if a generated file is out of date (CI runs this)

cd mcp
npm install
npm test         # tests for the MCP server
node src/index.js  # run the MCP server (stdio)
```

## Rules for AI agents

1. **Arabic first.** `X.md` is the Arabic file. `X.en.md` is the English file. Change both together.
2. **Every public text is bilingual.** Each entry has `summary.en` and `summary.ar`. Write both. Use simple, plain words. No marketing words.
3. **"Official" needs proof.** Set `official: true` only when the owner published the resource on its own domain or in its own GitHub or Hugging Face org. Put that link in `official_evidence`. If you cannot prove it, use `official: false`.
4. **No guessed data.** Never invent a URL, a licence, a publisher, a size or a date. Open the real page and check it. If you cannot check a field, leave it out (when it is optional) or do not add the entry.
5. **Never edit generated files by hand.** `CATALOG.md`, `CATALOG.en.md`, `index.json` and `llms.txt` come from `npm run build`. Change the YAML in `entries/`, then run the build.
6. **One entry, one file.** The file name must match the `id`, and the file must live in `entries/<type>/`.
7. **Keep the quality bar** in [CONTRIBUTING.en.md](CONTRIBUTING.en.md): the link works, the resource is public, it is useful for Arabic or the region, and paid-only resources say so.
8. **Run `npm run check` before you commit.** It must pass.
9. **Fill the audience fields.** Every entry needs `audience`, `industries` and `tasks` (one to four), with ids from `taxonomy.json` only. Never invent a new id: the build fails. `works_with` is optional: name a tool only when the entry's own docs name it (an MCP server is `any-mcp-client`; a Python package is `code`). Set `company` to the publisher's id in `companies/` when the publisher is an organisation (never a single person). Entries with audience `business` also need `summary_plain` (`en` and `ar`, 20 to 160 characters): one plain sentence a non-developer understands.
10. **Company records need proof too.** Add `website` only after you checked that it loads. Use the Arabic name only when the company uses one in public; else repeat the Latin name in `ar`.
