# Country AI profiles

[العربية](README.md)

One file per country of the Arab League (22 countries). Each file lists the public facts about AI in that country: the national AI strategy, the authorities, laws and guidelines, national models, open data and initiatives.

The website shows every profile at https://diwan-ai.github.io/en/country/.

## Scope

- The 22 member countries of the Arab League.
- Government facts only: strategies, authorities, laws, guidelines, national models, open data portals and government initiatives.
- Companies, directory entries, events and communities are not repeated here. The website finds them from the country code in their own files (`country`, `regions`, `countries`).

## Rules

- **Facts only.** Every item links to an official source: the government's own website, or state media when no official page exists (the item then says so).
- **No score and no ranking of countries.** The website shows each company's own Agent-Ready score only.
- **Not checked = not listed.** When we could not check a fact or a link, it stays out of the lists. It goes in the `notes` field with the reason.
- **Neutral words.** Where rival authorities exist, the summary says so and names the source we used.
- **Arabic first.** Every text is in Arabic and English.
- `strategy_status`: `published` (official text online), `announced` (adopted or presented, no full official text found) or `none` (no national AI strategy found).
- `sources_checked` is the day all links in the file were checked.

## Propose a fix

- Open an [issue](https://github.com/diwan-ai/diwan/issues/new?labels=report) with the label `report`: say which country, which fact, and give the official link.
- Or send a pull request that edits the country file. Run `npm run check` before you send it.

## File format

The schema is [`schema/country.schema.json`](../schema/country.schema.json). `npm run build` checks every file and writes the countries into `index.json` and `llms.txt`.
