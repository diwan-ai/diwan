<p align="center"><img src="assets/banner.jpg" alt="Diwan: a majlis at dusk with an open book turning into a network of light (AI-generated image)" width="100%"></p>

# Diwan

[العربية](README.md)

The open record of Arabic and MENA AI: models, datasets, benchmarks, packages, agent skills, plugins and MCP servers.

## Why Diwan

Arabic AI resources are scattered across many small lists, and most of them stop at research. Developers who build products and AI agents for the region need one place that is current, bilingual and honest about who stands behind each resource.

## What makes it different

- **One record for everything.** From models to MCP servers, in Arabic and English.
- **Official or community.** An entry is marked official only when its owner published it, with a link that proves it.
- **Readable by agents.** Every entry is a YAML file. The build makes `index.json` and `llms.txt` so AI agents can read the whole record.
- **Kept alive by machines.** Every pull request is checked against a schema, and a weekly job checks every link.

## Browse

- [Catalog in English](CATALOG.en.md)
- [Catalog in Arabic](CATALOG.md)
- [index.json](index.json) for tools and agents
- [llms.txt](llms.txt) for AI agents

## Add a resource

1. Copy any file in `entries/<type>/` and fill it in. The file name must match the `id`.
2. Write the summary in both English and Arabic.
3. Run `npm install` and `npm run build`, then open a pull request.

Read [CONTRIBUTING.en.md](CONTRIBUTING.en.md) for the full rules.

## Licence

The data in `entries/` is CC0 (public domain). The code is MIT.
