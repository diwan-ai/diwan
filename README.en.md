<p align="center"><img src="assets/banner.jpg" alt="Diwan: a majlis at dusk with an open book turning into a network of light (AI-generated image)" width="100%"></p>

<p align="center">

[![check](https://github.com/diwan-ai/diwan/actions/workflows/check.yml/badge.svg)](https://github.com/diwan-ai/diwan/actions/workflows/check.yml)
[![code: MIT](https://img.shields.io/badge/code-MIT-blue)](https://github.com/diwan-ai/diwan/blob/main/LICENSE)
[![data: CC0-1.0](https://img.shields.io/badge/data-CC0--1.0-1f6f4a)](https://github.com/diwan-ai/diwan/blob/main/LICENSE-DATA)
[![entries](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdiwan-ai%2Fdiwan%2Fmain%2Findex.json&query=%24.count&label=entries&color=c9a227)](https://diwan-ai.github.io)
[![npm @diwan-ai/mcp](https://img.shields.io/npm/v/%40diwan-ai%2Fmcp?label=npm%20%40diwan-ai%2Fmcp)](https://www.npmjs.com/package/@diwan-ai/mcp)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.diwan--ai%2Fdiwan-6f42c1)](https://registry.modelcontextprotocol.io/v0/servers?search=diwan)
[![Hugging Face dataset](https://img.shields.io/badge/Hugging%20Face-diwan--ai%2Fdiwan-ffcc4d)](https://huggingface.co/datasets/diwan-ai/diwan)
[![website](https://img.shields.io/website?url=https%3A%2F%2Fdiwan-ai.github.io&label=website)](https://diwan-ai.github.io)

</p>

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
