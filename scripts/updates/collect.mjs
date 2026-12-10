// The updates robot. Reads updates/sources.yaml (the allow-list), fetches each source, keeps only the items
// that pass updates/filters.json, and writes new files to updates/news/ and updates/events/.
//
//   node scripts/updates/collect.mjs            write the new items
//   node scripts/updates/collect.mjs --dry-run  only print what it would add
//
// Rules (see updates/README.en.md): only allow-listed sources; 1 item per source per 7 days; at most 15 new
// items per run; stable ids; seed items are never edited; nothing is ever deleted.
// GITHUB_TOKEN (optional) raises the GitHub API limit. Run `npm run build` after it to update index.json.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import {
  decide, dedupe, rateLimit, buildId, watchMatch, parseFeed, parseIcs, countryOf, localDay,
  isInactive, oneLine, plain, hasWord, parseSitemap, parsePage,
} from "./lib.mjs";

const root = new URL("../..", import.meta.url).pathname;
const DRY = process.argv.includes("--dry-run");
const today = new Date().toISOString().slice(0, 10);
const UA = { "User-Agent": "diwan-updates-robot (+https://github.com/diwan-ai/diwan)" };

const readYaml = (p) => YAML.parse(readFileSync(p, "utf8"));
const { sources, mcp_registry_watch: watch } = readYaml(join(root, "updates/sources.yaml"));
const filters = JSON.parse(readFileSync(join(root, "updates/filters.json"), "utf8"));
const index = JSON.parse(readFileSync(join(root, "index.json"), "utf8"));
const entryName = new Map(index.entries.map((e) => [e.id, e.name]));
// Short company names for titles: "Qatar Computing Research Institute (QCRI)" -> "QCRI".
const companyName = new Map(index.companies.map((c) => [c.id, c.name.en.match(/\(([A-Za-z0-9&]+)\)$/)?.[1] || c.name.en]));

function readDir(kind) {
  const dir = join(root, "updates", kind);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".yaml")).map((f) => readYaml(join(dir, f))) : [];
}
const existingNews = readDir("news");
const existingEvents = readDir("events");
const communities = readDir("communities");
const communityName = new Map(communities.map((c) => [c.id, c.name.en]));

async function get(url, { json = false, headers = {} } = {}) {
  const res = await fetch(url, { headers: { ...UA, ...headers }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return json ? res.json() : res.text();
}
const ghHeaders = () => (process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json" } : { Accept: "application/vnd.github+json" });
const day = (iso) => String(iso || "").slice(0, 10);
const isFirst = (v) => /^v?(0\.1\.0|1\.0\.0|1\.0)$/.test(String(v || ""));
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

// ---------- one fetcher per source kind; each returns candidate items ----------

async function githubReleases(s) {
  const name = (s.entry && entryName.get(s.entry)) || s.repo.split("/")[1];
  const owner = (s.company && companyName.get(s.company)) || s.repo.split("/")[0];
  let rows;
  if (s.mode === "tags") {
    // Tags have no API date: the Atom feed lists them with dates.
    rows = parseFeed(await get(`https://github.com/${s.repo}/releases.atom`)).map((r) => ({
      tag: r.url.split("/").pop() || r.title, title: r.title, body: r.summary, date: r.date, url: r.url, prerelease: false,
    }));
  } else {
    const list = await get(`https://api.github.com/repos/${s.repo}/releases?per_page=10`, { json: true, headers: ghHeaders() });
    rows = list.filter((r) => !r.draft).map((r) => ({
      tag: r.tag_name, title: r.name || r.tag_name, body: r.body || "", date: day(r.published_at), url: r.html_url, prerelease: r.prerelease,
    }));
  }
  return rows.map((r) => {
    const ver = String(r.tag).replace(/^v/i, "");
    // The release title already says the version ("Jais Voice 1.1.0"): use it alone. Else "<name> <tag>: <title>".
    const own = r.title && r.title.includes(ver) && /[a-z]{3}/i.test(r.title.replace(ver, ""));
    const extra = !own && r.title && r.title !== r.tag && !r.title.includes(name) ? `: ${r.title.replace(r.tag, "").replace(/^[\s:–—-]+/, "")}` : "";
    const first = isFirst(r.tag) && s.company;
    return {
      id: buildId(s.id, r.tag),
      kind: first ? "company-update" : "release",
      title: clip(own ? r.title : `${name} ${r.tag}${extra}`.replace(/:\s*$/, ""), 140),
      summary: oneLine(r.body) || `New version ${r.tag} of ${name} by ${owner}, published on GitHub.`,
      date: r.date, url: r.url, version: r.tag, prerelease: r.prerelease,
    };
  });
}

async function huggingfaceOrg(s) {
  const owner = (s.company && companyName.get(s.company)) || s.org;
  const out = [];
  for (const [type, url] of [["model", s.url], ["dataset", s.datasets_url]]) {
    if (!url) continue;
    for (const m of await get(url, { json: true })) {
      const tags = m.tags || [];
      const langTags = tags.map((t) => t.replace(/^language:/, ""));
      const short = m.id.split("/")[1];
      out.push({
        id: buildId(s.id, short),
        kind: "release",
        title: clip(`${owner} publishes ${short} on Hugging Face`, 140),
        summary: type === "model"
          ? `New ${m.pipeline_tag ? `${m.pipeline_tag.replace(/-/g, " ")} ` : ""}model ${m.id} on Hugging Face${langTags.includes("ar") ? ", with Arabic in its language list" : ""}.`
          : `New dataset ${m.id} on Hugging Face${langTags.includes("ar") ? ", tagged Arabic" : ""}.`,
        date: day(m.createdAt), url: `https://huggingface.co/${type === "dataset" ? "datasets/" : ""}${m.id}`,
        version: short, hfId: m.id, hfType: type, pipelineTag: m.pipeline_tag, langTags,
      });
    }
  }
  return out;
}

async function mcpRegistry(s) {
  const since = new Date(Date.now() - 14 * 86400000).toISOString();
  const out = [];
  let cursor = "";
  for (let page = 0; page < 20; page++) {
    const url = `https://registry.modelcontextprotocol.io/v0.1/servers?updated_since=${encodeURIComponent(since)}&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const data = await get(url, { json: true });
    for (const row of data.servers || []) {
      const sv = row.server || {};
      const meta = row._meta?.["io.modelcontextprotocol.registry/official"] || {};
      const w = watchMatch(sv.name, watch);
      if (!w) continue;
      const label = sv.title || (w.entry && entryName.get(w.entry)) || sv.name;
      out.push({
        id: buildId("mcp", `${sv.name}-${sv.version}`),
        kind: sv.version === "1.0.0" || sv.version === "0.1.0" ? (w.company ? "company-update" : "release") : "release",
        title: clip(`${label} MCP server ${sv.version} in the MCP Registry`, 140),
        summary: oneLine(sv.description || "") || `Version ${sv.version} of ${sv.name} in the official MCP Registry.`,
        date: day(meta.publishedAt), url: `https://registry.modelcontextprotocol.io/v0.1/servers/${encodeURIComponent(sv.name)}/versions`,
        version: sv.version, registryName: sv.name, watch: w,
        company: w.company, entry: w.entry,
      });
    }
    cursor = data.metadata?.nextCursor;
    if (!cursor || !(data.servers || []).length) break;
  }
  return out;
}

async function rss(s) {
  return parseFeed(await get(s.url)).map((r) => ({
    id: buildId(s.id, r.url.replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "") || r.guid),
    kind: "company-update",
    title: clip(r.title, 140),
    summary: oneLine(r.summary) || r.title,
    date: r.date, url: r.url,
  }));
}

// A news section with no feed: read the owner's sitemap.xml, take the newest pages that match, and read the
// title, description and published date from each page. Gentle: at most max_pages (default 5) pages per run.
async function sitemap(s) {
  const match = new RegExp(s.match);
  const since = new Date(Date.now() - filters.max_age_days * 86400000).toISOString().slice(0, 10);
  const rows = parseSitemap(await get(s.url))
    .filter((r) => match.test(r.loc) && r.lastmod && r.lastmod >= since)
    .sort((a, b) => b.lastmod.localeCompare(a.lastmod))
    .slice(0, s.max_pages || 5);
  const out = [];
  for (const r of rows) {
    const p = parsePage(await get(r.loc));
    if (!p.title) continue;
    out.push({
      id: buildId(s.id, r.loc.replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "").split("/").pop()),
      kind: "company-update",
      title: clip(p.title, 140),
      summary: p.summary || p.title, // the full description, so the filters see all of it; cut when written
      date: p.date, url: r.loc,
    });
  }
  return out;
}

async function ics(s) {
  const owner = (s.community && communityName.get(s.community)) || (s.company && companyName.get(s.company)) || s.id;
  return parseIcs(await get(s.url)).map((e) => {
    const title = e.title.replace(/^\[[^\]]+\]\s*/, "").trim();
    // The title often names the city ("Tel Aviv | ..."): read it with the location. A place outside the region gives "".
    const place = `${e.location || ""} ${e.title}`;
    const country = countryOf(place, s.countries, e.geo) || (s.geo_required || e.geo ? "" : s.countries?.[0] || "");
    const online = !e.geo && /zoom|youtube|google meet|teams\.microsoft|online|virtual/i.test(`${e.location} ${e.description}`);
    const desc = plain((e.description || "").replace(/Get up-to-date information at:\s*\S+/i, "").replace(/Address:[\s\S]*$/i, ""));
    return {
      id: buildId(s.id, `${localDay(e.startsAt, country)}-${title}`),
      title, country,
      starts: localDay(e.startsAt, country) || e.starts,
      ends: e.ends && e.ends > e.starts ? e.ends : undefined,
      attendance: online ? "online" : "offline",
      url: e.url,
      organizer: owner,
      summary: oneLine(desc) || `An event on the ${owner} calendar.`,
    };
  });
}

const FETCH = { github_releases: githubReleases, huggingface_org: huggingfaceOrg, mcp_registry: mcpRegistry, rss, sitemap, ics };

// ---------- run ----------

const report = { checked: 0, failed: [], dropped: {}, news: [], events: [], inactive: [] };
const newsCands = [];
const eventCands = [];
const latestEventOf = new Map(); // community id -> newest event day seen on its calendar

for (const s of sources) {
  const fn = FETCH[s.kind];
  if (!fn) continue;
  let items;
  try {
    items = await fn(s);
    report.checked++;
  } catch (err) {
    report.failed.push(`${s.id}: ${err.message}`);
    continue;
  }
  if (s.kind === "ics") {
    for (const e of items) {
      if (s.community && e.starts && e.starts <= today) latestEventOf.set(s.community, [latestEventOf.get(s.community) || "", e.starts].sort().at(-1));
      // Events: upcoming only, inside the allowed countries, with an agentic word.
      if (!e.starts || e.starts < today || !e.url) { report.dropped[`${s.id}: past or no link`] = (report.dropped[`${s.id}: past or no link`] || 0) + 1; continue; }
      if (!e.country) { report.dropped[`${s.id}: outside the region`] = (report.dropped[`${s.id}: outside the region`] || 0) + 1; continue; }
      if (!hasWord(`${e.title} ${e.summary}`, [...filters.agentic.en, ...filters.agentic.ar])) { report.dropped[`${s.id}: no agentic word`] = (report.dropped[`${s.id}: no agentic word`] || 0) + 1; continue; }
      eventCands.push({ ...e, source: s.id, community: s.community, company: s.company, date: e.starts });
    }
    continue;
  }
  for (const it of items) {
    const d = decide(it, s, filters, today);
    if (!d.keep) {
      const k = `${s.id}: ${d.reason}`;
      report.dropped[k] = (report.dropped[k] || 0) + 1;
      continue;
    }
    newsCands.push({ ...it, source: s.id, company: it.company || s.company, entry: it.entry || s.entry });
  }
}

const max = filters.max_new_per_run;
const pickedNews = rateLimit(dedupe(newsCands, existingNews), existingNews, { perSourceDays: filters.per_source_days, maxPerRun: max, watch });
// Events: dedupe by id and by link (seed events use the same Luma links).
const eventUrls = new Set(existingEvents.map((e) => e.url.replace("lu.ma/", "luma.com/")));
const eventIds = new Set(existingEvents.map((e) => e.id));
const pickedEvents = eventCands
  .filter((e) => !eventIds.has(e.id) && !eventUrls.has(e.url.replace("lu.ma/", "luma.com/")))
  .sort((a, b) => a.starts.localeCompare(b.starts))
  .slice(0, Math.max(0, max - pickedNews.length));

const write = (kind, id, obj) => {
  mkdirSync(join(root, "updates", kind), { recursive: true });
  writeFileSync(join(root, "updates", kind, `${id}.yaml`), YAML.stringify(obj, { lineWidth: 0 }));
};

for (const n of pickedNews) {
  const obj = {
    id: n.id, kind: n.kind, title: { ar: "", en: n.title }, date: n.date,
    ...(n.company ? { company: n.company } : {}), ...(n.entry ? { entry: n.entry } : {}),
    ...(n.version ? { version: String(n.version) } : {}),
    url: n.url, summary: { ar: "", en: oneLine(n.summary) }, origin: "robot", source: n.source, checked: today,
  };
  report.news.push(`${n.date} ${n.id} (${n.kind}): ${n.title}`);
  if (!DRY) write("news", n.id, obj);
}
for (const e of pickedEvents) {
  const obj = {
    id: e.id, title: { ar: "", en: e.title }, kind: "meetup", starts: e.starts, ...(e.ends ? { ends: e.ends } : {}),
    attendance: e.attendance, country: e.country, url: e.url, organizer: e.organizer,
    ...(e.company ? { company: e.company } : {}), ...(e.community ? { community: e.community } : {}),
    summary: { ar: "", en: e.summary }, origin: "robot", source: e.source, checked: today,
  };
  report.events.push(`${e.starts} ${e.id} [${e.country}]: ${e.title}`);
  if (!DRY) write("events", e.id, obj);
}

// Communities: mark inactive when the newest activity we know (the file, or its calendar) is older than 6 months.
for (const c of communities) {
  if (c.status !== "active") continue;
  const newest = [c.activity_date || "", latestEventOf.get(c.id) || ""].sort().at(-1);
  const hasSource = sources.some((s) => s.community === c.id);
  if (hasSource && isInactive(newest, today, filters.inactive_after_days)) {
    report.inactive.push(c.id);
    if (!DRY) write("communities", c.id, { ...c, status: "inactive", checked: today });
  }
}

console.log(`${DRY ? "[dry run] " : ""}${today}: ${report.checked} sources read, ${report.failed.length} failed.`);
if (report.failed.length) console.log(`Failed:\n  ${report.failed.join("\n  ")}`);
console.log(`New news items (${report.news.length}):${report.news.length ? `\n  ${report.news.join("\n  ")}` : " none"}`);
console.log(`New events (${report.events.length}):${report.events.length ? `\n  ${report.events.join("\n  ")}` : " none"}`);
if (report.inactive.length) console.log(`Communities now inactive: ${report.inactive.join(", ")}`);
const dropped = Object.entries(report.dropped).sort((a, b) => b[1] - a[1]);
if (dropped.length) console.log(`Dropped (reason: count):\n  ${dropped.map(([k, v]) => `${k}: ${v}`).join("\n  ")}`);
// For the workflow: the number of new files.
if (process.env.GITHUB_OUTPUT && !DRY) writeFileSync(process.env.GITHUB_OUTPUT, `new=${report.news.length + report.events.length}\n`, { flag: "a" });
