# Diwan updates

[العربية](README.md)

This folder is the "updates" section of Diwan: what is new in agentic AI (agents, LLMs, MCP) for Arabic and the MENA region.
The website shows it at https://diwan-ai.github.io/updates/ (Arabic) and https://diwan-ai.github.io/en/updates/ (English).

## What we collect

- **Events** (`events/`): conferences, meetups, hackathons, workshops and shared tasks about agents and LLMs, in the region or for Arabic.
- **Communities** (`communities/`): open groups where people build with agents and LLMs, with proof of activity in the last 6 months.
- **News** (`news/`): tool and model releases, and company updates (a new product, MCP server, agent API or model family).
- "New in the directory" is not stored here. The website makes it from the `added` date of each entry.

## From where

Only from the trusted sources in [`sources.yaml`](sources.yaml) (the allow-list): GitHub releases of listed projects and companies,
Hugging Face organisations, exact names in the official MCP Registry, a few official RSS feeds, and Luma event calendars.
A source is added only when it is the owner's own repo, organisation, feed or calendar.

Some newsrooms have no feed. For them the robot reads the owner's `sitemap.xml` (a list of the site's pages) and takes
the newest news pages, at most 5 per run. It reads the title and the real publish date from each page.

Big MENA AI names, checked on 2026-12-10:

| Who | Source we use | No feed (blocked or not found) |
| --- | --- | --- |
| HUMAIN | Hugging Face `humain-ai` | humain.com (blocks robots) |
| TII / Falcon | Hugging Face `tiiuae`, Falcon blog RSS, tii.ae news (sitemap) | tii.ae has no RSS |
| QCRI / Fanar | Hugging Face `QCRI` (Fanar models), HBKU RSS, GitHub `qcri` | fanar.qa (news only inside the home page) |
| MBZUAI | Hugging Face `MBZUAI`, `IFM`, `MBZUAI-Paris`, Jais Voice releases | mbzuai.ac.ae and ifm.mbzuai.ac.ae (block robots) |
| Inception (G42) | Hugging Face `inception42` (Jais) | inceptionai.ai (blocks robots) |
| Core42 (G42) | core42.ai news (sitemap) | g42.ai (blocks robots) |
| SDAIA | none yet | sdaia.gov.sa (news loads by script, no feed) |
| UAE AI Office | none yet | ai.gov.ae (blocks robots) |
| LEAP, DeepFest | none yet | onegiantleap.com, deepfest.com (block robots, no calendar file) |

## How it works

- `seed` items were added and checked by a person.
- `robot` items are added every day by [`scripts/updates/collect.mjs`](../scripts/updates/collect.mjs), with no human approval.
- The safety rules, in [`filters.json`](filters.json):
  - only allow-listed sources;
  - an item must be about a listed entry or company, or have both a region word and an agentic word;
  - no pre-releases, chores, format copies, marketing posts or off-topic words;
  - at most 1 item per source in 7 days, and at most 15 new items per run;
  - stable ids (`<source>-<version>`), so the same item is never added twice;
  - seed items are never edited, and nothing is deleted. Past events stay as "past". A community with no activity for 6 months becomes `inactive`.
- Robot items start with English text only. The website shows the English text on Arabic pages with a small "in English" tag.
- Run it yourself: `node scripts/updates/collect.mjs --dry-run` prints what it would add. Tests: `npm run test:updates`.

## Machine Arabic

- Once a week (on Saturday), a job on the founder's computer writes Arabic for robot items that have English only.
- It uses the local Codex CLI and the Diwan word list (`tools/ar-glossary.json`), then checks each text: Arabic letters present, not longer than 2 times the English, and product, company and model names kept.
- Each translated item gets `ar_machine: true`. A person has not checked this Arabic yet. You can fix it in a pull request.
- Run it yourself: `node scripts/updates/translate-local.mjs --dry-run` prints what it would translate.

## How to report a problem

Every item on the website has a "Report a problem" link. It opens a GitHub issue in diwan-ai/diwan with the item id.
You can also open an issue yourself, or send a pull request that fixes or removes the file.

## Licence

The data is CC0, like the rest of Diwan.
