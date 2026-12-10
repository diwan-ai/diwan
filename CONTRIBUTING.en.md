# Contributing to Diwan

[العربية](CONTRIBUTING.md)

Thank you for helping. Every entry you add or check makes the record better for thousands of developers.

## What belongs in Diwan

A resource belongs here when it is useful to people who build AI for Arabic or for the MENA region. Examples: Arabic or regional models, datasets, benchmarks, Arabic NLP and right-to-left packages, agent skills and plugins, and MCP servers or agent-ready APIs from regional companies and governments.

## The quality bar

- The link works and the resource is public.
- It has a real use for Arabic or for the region.
- It is at least 30 days old, or it comes from its official owner.
- The summary is one sentence, in both English and Arabic, with no marketing words.
- Paid-only resources say so in the summary.

## Official or community

Set `official: true` only when the owner published the resource on its own domain or in its own GitHub or Hugging Face organisation. Put the link that proves it in `official_evidence`. Everything else is community, and community entries are welcome.

## How to add an entry

1. Pick the type folder in `entries/` (model, dataset, benchmark, package, skill, plugin, mcp-server, api, list or guide).
2. Copy an existing file, rename it to your `id`, and fill in every field.
3. Optional: add `logo` with a direct https link to the publisher's logo image. Leave it out and the website finds a logo itself.
4. Run `npm install` then `npm run build`. Fix any error it prints.
5. Open one pull request per entry.

## Who it is for: audience, industry, task, tool and company

Every entry has these fields. The ids come from the fixed lists in [taxonomy.json](taxonomy.json). The build fails when an id is not in the list. To add a new id, open a separate pull request that changes `taxonomy.json`.

| Field | Required | What to write |
|---|---|---|
| `audience` | yes | Who it is for: `business` (ready to add to Claude, ChatGPT or other AI tools), `developer` (packages, APIs, SDKs), `researcher` (models, datasets, benchmarks), `leader` (company readiness). One or more. |
| `industries` | yes | One or more industry ids. Use `general` when it is not for one industry, and `language-tech` for Arabic language tools. |
| `tasks` | yes | One to four task ids: what it helps you do. |
| `works_with` | no | Tool ids, such as `claude`, `chatgpt`, `cursor`, `any-mcp-client` or `code`. Only name a tool when the entry's own docs name it. |
| `company` | no | The id of the publisher's file in `companies/`. Only for organisations, never for one person. |
| `summary_plain` | when `audience` has `business` | One plain sentence (20 to 160 characters) in `en` and `ar`: what it does for you, with no technical words. |

### Company records

Each company is one file: `companies/<id>.yaml`. It follows `schema/company.schema.json`: `id`, `name` (`en` and `ar`; use the Arabic name only when the company uses one in public, else repeat the Latin name), `country`, `sector` (an industry id), and optional `website` (only when you checked that it loads), `github`, `huggingface` and `logo`.

## Review others

Please review at least one other open pull request when you open yours. Shared review keeps Diwan fast and fair.

## Credit

Every merged entry and every review counts toward co-authorship of the yearly State of Arabic Agentic AI report.
