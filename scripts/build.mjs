// Builds every generated file from entries/**/*.yaml, companies/*.yaml and updates/ (events, communities, news).
// node scripts/build.mjs          -> validate and write the files
// node scripts/build.mjs --check  -> validate and fail if a generated file is out of date
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import YAML from "yaml";
import Ajv from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const root = new URL("..", import.meta.url).pathname;
const check = process.argv.includes("--check");

const TYPES = [
  ["model", "Models", "النماذج"],
  ["dataset", "Datasets", "مجموعات البيانات"],
  ["benchmark", "Benchmarks and leaderboards", "معايير التقييم ولوحات الصدارة"],
  ["package", "Packages and libraries", "الحزم والمكتبات"],
  ["skill", "Agent skills", "مهارات الوكلاء"],
  ["plugin", "Plugins", "الإضافات"],
  ["mcp-server", "MCP servers", "خوادم MCP"],
  ["api", "Agent-ready APIs", "واجهات برمجة التطبيقات الجاهزة للوكلاء"],
  ["guide", "Guides and frameworks", "أدلة وأُطر"],
  ["list", "Other lists", "قوائم أخرى"],
];

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : d.name.endsWith(".yaml") ? [join(dir, d.name)] : []);
}

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(JSON.parse(readFileSync(join(root, "schema/entry.schema.json"), "utf8")));
const validateCompany = ajv.compile(JSON.parse(readFileSync(join(root, "schema/company.schema.json"), "utf8")));
const readSchema = (name) => JSON.parse(readFileSync(join(root, `schema/${name}.schema.json`), "utf8"));
const eventSchema = readSchema("event");
ajv.addSchema(eventSchema);
const validateUpdate = {
  events: ajv.getSchema(eventSchema.$id),
  communities: ajv.compile(readSchema("community")),
  news: ajv.compile(readSchema("news")),
};

// The fixed lists. Every audience, industry, task and tool id must be in taxonomy.json.
const taxonomy = JSON.parse(readFileSync(join(root, "taxonomy.json"), "utf8"));
const LISTS = ["audiences", "industries", "tasks", "works_with"];
const known = Object.fromEntries(LISTS.map((k) => [k, new Set(taxonomy[k].map((x) => x.id))]));
const FIELDS = [["audience", "audiences"], ["industries", "industries"], ["tasks", "tasks"], ["works_with", "works_with"]];

const errors = [];

// Companies: one file per company in companies/.
const companyIds = new Set();
const companies = walk(join(root, "companies")).map((file) => {
  const rel = file.slice(root.length);
  const c = YAML.parse(readFileSync(file, "utf8"));
  if (!validateCompany(c)) errors.push(`${rel}: ${ajv.errorsText(validateCompany.errors)}`);
  if (c.id !== basename(file, ".yaml")) errors.push(`${rel}: id must match the file name`);
  if (companyIds.has(c.id)) errors.push(`${rel}: duplicate company id ${c.id}`);
  if (c.sector && !known.industries.has(c.sector)) errors.push(`${rel}: sector "${c.sector}" is not an industry id in taxonomy.json`);
  companyIds.add(c.id);
  return c;
}).sort((a, b) => a.id.localeCompare(b.id));

const seen = new Set();
const entries = walk(join(root, "entries")).map((file) => {
  const rel = file.slice(root.length);
  const e = YAML.parse(readFileSync(file, "utf8"));
  if (!validate(e)) errors.push(`${rel}: ${ajv.errorsText(validate.errors)}`);
  if (e.id !== basename(file, ".yaml")) errors.push(`${rel}: id must match the file name`);
  if (!rel.startsWith(`entries/${e.type}/`)) errors.push(`${rel}: must live in entries/${e.type}/`);
  if (seen.has(e.id)) errors.push(`${rel}: duplicate id ${e.id}`);
  for (const [field, list] of FIELDS) {
    for (const id of e[field] || []) {
      if (!known[list].has(id)) errors.push(`${rel}: ${field} "${id}" is not in taxonomy.json ${list}. Use one of: ${[...known[list]].join(", ")}`);
    }
  }
  if (e.company && !companyIds.has(e.company)) errors.push(`${rel}: company "${e.company}" has no file companies/${e.company}.yaml`);
  seen.add(e.id);
  return e;
});
// Updates: events, communities and news (releases and company updates). See updates/README.en.md.
const updatesDir = join(root, "updates");
const sourceIds = new Set();
if (existsSync(join(updatesDir, "sources.yaml"))) {
  const src = YAML.parse(readFileSync(join(updatesDir, "sources.yaml"), "utf8"));
  for (const s of src.sources || []) {
    if (sourceIds.has(s.id)) errors.push(`updates/sources.yaml: duplicate source id ${s.id}`);
    sourceIds.add(s.id);
  }
}
const updates = {};
const updateIds = new Set();
for (const kind of ["communities", "events", "news"]) {
  const dir = join(updatesDir, kind);
  updates[kind] = (existsSync(dir) ? walk(dir) : []).map((file) => {
    const rel = file.slice(root.length);
    const u = YAML.parse(readFileSync(file, "utf8"));
    if (!validateUpdate[kind](u)) errors.push(`${rel}: ${ajv.errorsText(validateUpdate[kind].errors)}`);
    if (u.id !== basename(file, ".yaml")) errors.push(`${rel}: id must match the file name`);
    if (updateIds.has(`${kind}/${u.id}`)) errors.push(`${rel}: duplicate id ${u.id}`);
    updateIds.add(`${kind}/${u.id}`);
    const text = u.title || u.name;
    if (u.origin === "seed" && (!text?.ar || !u.summary?.ar)) errors.push(`${rel}: seed items need the Arabic text (title/name.ar and summary.ar)`);
    if (u.origin === "robot" && !u.source) errors.push(`${rel}: robot items need a source`);
    if (u.source && !sourceIds.has(u.source)) errors.push(`${rel}: source "${u.source}" is not in updates/sources.yaml`);
    if (u.company && !companyIds.has(u.company)) errors.push(`${rel}: company "${u.company}" has no file companies/${u.company}.yaml`);
    if (u.entry && !seen.has(u.entry)) errors.push(`${rel}: entry "${u.entry}" is not in entries/`);
    if (u.ends && u.starts && u.ends < u.starts) errors.push(`${rel}: ends is before starts`);
    return u;
  });
}
for (const ev of updates.events) {
  if (ev.community && !updateIds.has(`communities/${ev.community}`)) errors.push(`updates/events/${ev.id}.yaml: community "${ev.community}" has no file updates/communities/${ev.community}.yaml`);
}
updates.events.sort((a, b) => a.starts.localeCompare(b.starts) || a.id.localeCompare(b.id));
updates.communities.sort((a, b) => a.name.en.localeCompare(b.name.en));
updates.news.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));

// Countries: one AI profile per Arab League country in countries/<id>.yaml. Facts only, no score.
const validateCountry = ajv.compile(readSchema("country"));
const countriesDir = join(root, "countries");
const countries = (existsSync(countriesDir) ? walk(countriesDir) : []).map((file) => {
  const rel = file.slice(root.length);
  const c = YAML.parse(readFileSync(file, "utf8"));
  if (!validateCountry(c)) errors.push(`${rel}: ${ajv.errorsText(validateCountry.errors)}`);
  if (c.id !== basename(file, ".yaml")) errors.push(`${rel}: id must match the file name`);
  for (const x of [...(c.strategy || []), ...(c.laws || []), ...(c.national_models || [])]) {
    if (x.entry && !seen.has(x.entry)) errors.push(`${rel}: entry "${x.entry}" is not in entries/`);
  }
  for (const a of c.authorities || []) {
    if (a.company && !companyIds.has(a.company)) errors.push(`${rel}: company "${a.company}" has no file companies/${a.company}.yaml`);
  }
  return c;
}).sort((a, b) => a.id.localeCompare(b.id));

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
entries.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));

const badge = (e, lang) => e.official ? (lang === "ar" ? "✅ رسمي" : "✅ Official") : (lang === "ar" ? "مجتمعي" : "Community");
const cell = (s) => String(s).replace(/\|/g, "\\|");

function catalog(lang) {
  const ar = lang === "ar";
  const out = [];
  if (ar) out.push('<div dir="rtl">', "");
  out.push(ar ? "# فهرس ديوان" : "# Diwan catalog", "");
  out.push(ar
    ? `> هذا الملف يُولَّد تلقائيًّا من مجلد \`entries/\`، فلا تعدّله يدويًّا. عدد المدخلات: ${entries.length}.`
    : `> Generated from \`entries/\`. Do not edit by hand. Entries: ${entries.length}.`, "");
  out.push(ar ? "[English](CATALOG.en.md)" : "[العربية](CATALOG.md)", "");
  for (const [type, en, arTitle] of TYPES) {
    const rows = entries.filter((e) => e.type === type);
    if (!rows.length) continue;
    out.push(`## ${ar ? arTitle : en} (${rows.length})`, "");
    out.push(ar ? "| الاسم | الوصف | الناشر | الحالة | المنطقة |" : "| Name | Summary | Publisher | Status | Region |");
    out.push("|---|---|---|---|---|");
    for (const e of rows) {
      out.push(`| [${cell(e.name)}](${e.url}) | ${cell(ar ? e.summary.ar : e.summary.en)} | ${cell(e.publisher)} | ${badge(e, lang)} | ${e.regions.join(", ")} |`);
    }
    out.push("");
  }
  if (ar) out.push("</div>", "");
  return out.join("\n");
}

function llms() {
  const out = ["# Diwan", "", "> The open record of Arabic and MENA AI resources for developers and AI agents. Bilingual (Arabic and English).", ""];
  for (const [type, en] of TYPES) {
    const rows = entries.filter((e) => e.type === type);
    if (!rows.length) continue;
    out.push(`## ${en}`, "");
    for (const e of rows) out.push(`- [${e.name}](${e.url}): ${e.summary.en}${e.official ? " (official)" : ""}`);
    out.push("");
  }
  // Short lists by audience and by industry: names only.
  for (const [title, field, list] of [["By audience", "audience", "audiences"], ["By industry", "industries", "industries"]]) {
    out.push(`## ${title}`, "");
    for (const t of taxonomy[list]) {
      const names = entries.filter((e) => (e[field] || []).includes(t.id)).map((e) => e.name);
      if (names.length) out.push(`- ${t.en}: ${names.join(", ")}`);
    }
    out.push("");
  }
  // Updates: the newest news, the events and the communities. Only titles in English (the site has both languages).
  if (updates.news.length || updates.events.length || updates.communities.length) {
    out.push("## Updates: releases and company news", "");
    for (const n of updates.news.slice(0, 30)) out.push(`- ${n.date}: [${n.title.en}](${n.url})`);
    out.push("", "## Events", "");
    for (const ev of updates.events) out.push(`- ${ev.starts}${ev.ends ? ` to ${ev.ends}` : ""}: [${ev.title.en}](${ev.url}) (${[ev.city, ev.country, ev.attendance].filter(Boolean).join(", ")})`);
    out.push("", "## Communities", "");
    for (const c of updates.communities) out.push(`- [${c.name.en}](${c.url}): ${c.summary.en}`);
    out.push("");
  }
  // Countries: one line each. The site has the full profiles with a source link for every fact.
  if (countries.length) {
    out.push("## Country AI profiles", "", "Facts only, each with an official source link. No country score or ranking. Full profiles: https://diwan-ai.github.io/en/country/", "");
    for (const c of countries) out.push(`- [${c.name.en}](https://diwan-ai.github.io/en/country/${c.id}/): ${c.summary.en}`);
    out.push("");
  }
  return out.join("\n");
}

const files = {
  "index.json": JSON.stringify({
    count: entries.length,
    entries,
    companies,
    taxonomy: Object.fromEntries(LISTS.map((k) => [k, taxonomy[k]])),
    updates: { events: updates.events, communities: updates.communities, news: updates.news },
    countries,
  }, null, 2) + "\n",
  "CATALOG.en.md": catalog("en"),
  "CATALOG.md": catalog("ar"),
  "llms.txt": llms(),
};

let stale = 0;
for (const [name, body] of Object.entries(files)) {
  const path = join(root, name);
  const same = existsSync(path) && readFileSync(path, "utf8") === body;
  if (check && !same) { console.error(`${name} is out of date. Run: npm run build`); stale++; }
  if (!check && !same) writeFileSync(path, body);
}
if (stale) process.exit(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
console.log(`${plural(entries.length, "entry", "entries")}, ${plural(companies.length, "company", "companies")}, ${plural(updates.events.length, "event", "events")}, ${plural(updates.communities.length, "community", "communities")} and ${plural(updates.news.length, "news item", "news items")}, ${plural(countries.length, "country", "countries")} OK${check ? "" : ", files written"}`);
