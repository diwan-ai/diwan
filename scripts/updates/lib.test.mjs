// Tests for the updates robot helpers. No network: every input is a small fixture.
// Run: npm run test:updates
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  norm, hasWord, slug, buildId, isPrerelease, watchMatch, decide, dedupe, rateLimit, rateKey,
  isInactive, parseFeed, parseIcs, countryOf, localDay, oneLine,
} from "./lib.mjs";

const filters = JSON.parse(readFileSync(new URL("../../updates/filters.json", import.meta.url), "utf8"));
const TODAY = "2026-12-10";
const WATCH = [
  { name: "ai.quran/mcp", company: "quran-foundation", entry: "quran-mcp" },
  { name: "io.github.NBrain-Studio/nbrain-zatca-mcp", company: "nbrain", entry: "nbrain-zatca-mcp" },
  { name: "io.github.NBrain-Studio/*", company: "nbrain" },
];

test("norm makes Arabic forgiving", () => {
  assert.equal(norm("إطلاقُ المكتبة"), "اطلاق المكتبه");
});

test("hasWord matches on word edges, Arabic inside words", () => {
  assert.ok(hasWord("A new MCP server", ["mcp"]));
  assert.ok(!hasWord("hanzidrill", ["zid"]));
  assert.ok(!hasWord("management", ["agent"]));
  assert.ok(hasWord("نموذج لغوي كبير للعربية", ["نموذج لغوي"]));
});

test("id building is stable and short", () => {
  assert.equal(slug("v1.1.0-beta"), "v1-1-0-beta");
  assert.equal(buildId("gh-qcri-codebadger", "v0.9.1-beta"), "gh-qcri-codebadger-v0-9-1-beta");
  assert.equal(buildId("mcp", "ai.quran/mcp-1.1.90"), "mcp-ai-quran-mcp-1-1-90");
  const long = buildId("luma-claude-community", `2026-12-21-${"a very long event title ".repeat(10)}`);
  assert.ok(long.length <= 96);
  assert.equal(long, buildId("luma-claude-community", `2026-12-21-${"a very long event title ".repeat(10)}`));
});

test("pre-release versions", () => {
  for (const v of ["v1.0.0-rc.1", "2.0.0-beta", "0.4.0a1", "1.0b2", "nightly-2026"]) assert.ok(isPrerelease(v, filters), v);
  for (const v of ["v1.1.0", "1.1.90", "v4.4.0"]) assert.ok(!isPrerelease(v, filters), v);
});

test("registry watch: exact name or namespace/*", () => {
  assert.equal(watchMatch("ai.quran/mcp", WATCH).entry, "quran-mcp");
  assert.equal(watchMatch("io.github.NBrain-Studio/nbrain-zatca-mcp", WATCH).entry, "nbrain-zatca-mcp");
  assert.equal(watchMatch("io.github.NBrain-Studio/dental-mcp", WATCH).name, "io.github.NBrain-Studio/*");
  assert.equal(watchMatch("com.hanzidrill/hanzidrill", WATCH), null);
});

test("filter: listed entry is always relevant, pre-releases need the flag", () => {
  const src = { id: "gh-x", kind: "github_releases", entry: "rtlcss" };
  assert.equal(decide({ title: "rtlcss v4.4.0", summary: "Gradient flipping and fixes for inset support", version: "v4.4.0", date: "2026-11-26" }, src, filters, TODAY).keep, true);
  assert.equal(decide({ title: "x v1.0.0-rc.1", version: "v1.0.0-rc.1", date: "2026-11-26" }, src, filters, TODAY).reason, "pre-release");
  assert.equal(decide({ title: "x v0.9.1-beta", summary: "Adds DNS rebinding protection for the MCP endpoint", version: "v0.9.1-beta", date: "2026-11-26" }, { ...src, prereleases: true }, filters, TODAY).keep, true);
});

test("filter: too old, chore and off-topic items are dropped", () => {
  const src = { id: "gh-x", kind: "github_releases", entry: "x" };
  assert.match(decide({ title: "x v1", version: "v1", date: "2026-01-01" }, src, filters, TODAY).reason, /too old/);
  assert.equal(decide({ title: "x v1.0.1", summary: "chore: bump deps", version: "v1.0.1", date: "2026-12-01" }, src, filters, TODAY).reason, "chore");
  assert.equal(decide({ title: "Agent token sale", summary: "airdrop", date: "2026-12-01" }, src, filters, TODAY).reason, "off topic");
});

test("filter: listed company needs an agentic word", () => {
  const src = { id: "gh-tii", kind: "github_releases", company: "tii" };
  assert.equal(decide({ title: "px4-firmware v2", summary: "Drone flight controller update with new sensors", version: "v2", date: "2026-12-01" }, src, filters, TODAY).keep, false);
  assert.equal(decide({ title: "Falcon agent kit v1.2", summary: "Adds tool calling for the Falcon LLM family", version: "v1.2", date: "2026-12-01" }, src, filters, TODAY).keep, true);
});

test("filter: RSS marketing titles and launch-only sources", () => {
  const src = { id: "rss-unifonic-resources", kind: "rss", company: "unifonic", launch_only: true };
  assert.equal(decide({ title: "Mastering the AI agent waterfall", summary: "agents", date: "2026-12-01" }, src, filters, TODAY).reason, "marketing title");
  assert.match(decide({ title: "Inside the AI handover across agents", summary: "agents", date: "2026-12-01" }, src, filters, TODAY).reason, /launch/);
  assert.equal(decide({ title: "Unifonic launches an AI agent for WhatsApp", summary: "agent", date: "2026-12-01" }, src, filters, TODAY).keep, true);
});

test("filter: Hugging Face format copies and helper repos are dropped", () => {
  const src = { id: "hf-ifm", kind: "huggingface_org", company: "mbzuai" };
  const base = { date: "2026-12-05", pipelineTag: "text-generation", hfType: "model" };
  assert.equal(decide({ ...base, title: "K2", hfId: "IFM/K2-Horizon-7B-GGUF" }, src, filters, TODAY).reason, "format copy");
  assert.equal(decide({ ...base, title: "K2", hfId: "IFM/K2-Horizon-7B" }, src, filters, TODAY).keep, true);
  assert.match(decide({ ...base, title: "x", hfId: "IFM/discarded_samples", hfType: "dataset", langTags: ["ar"] }, src, filters, TODAY).reason, /helper/);
  assert.equal(decide({ ...base, title: "x", hfId: "IFM/web-corpus", hfType: "dataset", langTags: ["en"] }, src, filters, TODAY).keep, false);
});

test("filter: registry namespace servers need a region word", () => {
  const src = { id: "mcp-registry-official", kind: "mcp_registry" };
  const ns = WATCH[2];
  assert.equal(decide({ title: "Dental MCP", summary: "Dental clinic tools", date: "2026-12-06", watch: ns }, src, filters, TODAY).keep, false);
  assert.equal(decide({ title: "Saudi labour MCP", summary: "Saudi labour law tools", date: "2026-12-06", watch: ns }, src, filters, TODAY).keep, true);
  assert.equal(decide({ title: "x", date: "2026-12-06" }, src, filters, TODAY).keep, false);
});

test("dedupe by id, by url + version, and by a seed url", () => {
  const existing = [
    { id: "a", url: "https://github.com/x/y/releases/tag/v1", date: "2026-12-01" },
    { id: "quran-mcp-1-1-90", url: "https://registry.modelcontextprotocol.io/v0.1/servers/ai.quran%2Fmcp/versions", date: "2026-12-09" },
  ];
  const out = dedupe([
    { id: "a", url: "https://github.com/x/y/releases/tag/v9", date: "2026-12-02" },
    { id: "b", url: "https://github.com/x/y/releases/tag/v1", date: "2026-12-02" },
    { id: "mcp-ai-quran-mcp-1-1-91", url: existing[1].url, version: "1.1.91", date: "2026-12-10" },
    { id: "c", url: "https://github.com/x/y/releases/tag/v2", version: "v2", date: "2026-12-03" },
    { id: "c", url: "https://github.com/x/y/releases/tag/v2", version: "v2", date: "2026-12-03" },
  ], existing);
  assert.deepEqual(out.map((x) => x.id), ["mcp-ai-quran-mcp-1-1-91", "c"]);
});

test("rate limit: 1 per source per 7 days, newest kept, older than existing never", () => {
  const existing = [{ id: "seed", source: "mcp-registry-official", url: "https://registry.modelcontextprotocol.io/v0.1/servers/ai.quran%2Fmcp/versions", date: "2026-12-09" }];
  const cands = [
    { id: "q90", source: "mcp-registry-official", registryName: "ai.quran/mcp", date: "2026-12-10" },
    { id: "n1", source: "mcp-registry-official", registryName: "io.github.NBrain-Studio/a", date: "2026-12-06" },
    { id: "n2", source: "mcp-registry-official", registryName: "io.github.NBrain-Studio/b", date: "2026-12-05" },
    { id: "g1", source: "gh-a", date: "2026-12-08" },
    { id: "g2", source: "gh-a", date: "2026-12-01" },
    { id: "old", source: "gh-b", date: "2026-11-01" },
  ];
  const out = rateLimit(cands, [...existing, { id: "b0", source: "gh-b", date: "2026-11-20" }], { watch: WATCH });
  assert.deepEqual(out.map((x) => x.id).sort(), ["g1", "n1"]);
  assert.equal(rateKey({ source: "mcp-registry-official", registryName: "io.github.NBrain-Studio/zz" }, WATCH), "mcp-registry-official|io.github.NBrain-Studio/*");
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `s${i}`, source: `src-${i}`, date: "2026-12-01" }));
  assert.equal(rateLimit(many, [], { maxPerRun: 15 }).length, 15);
});

test("community inactive after 6 months only", () => {
  assert.equal(isInactive("2026-05-01", TODAY), true);
  assert.equal(isInactive("2026-09-01", TODAY), false);
  assert.equal(isInactive("", TODAY), false);
});

test("RSS and Atom parsing", () => {
  const rss = `<rss><channel><item><title><![CDATA[Salla launches MCP]]></title><link>https://salla.dev/blog/mcp/</link><pubDate>Sat, 15 Nov 2026 10:00:00 +0000</pubDate><description>&lt;p&gt;An MCP server&lt;/p&gt;</description></item></channel></rss>`;
  assert.deepEqual(parseFeed(rss)[0], { title: "Salla launches MCP", url: "https://salla.dev/blog/mcp/", date: "2026-11-15", summary: "An MCP server", guid: "https://salla.dev/blog/mcp/" });
  const atom = `<feed><entry><id>tag:github.com,2008:Repository/1/v4.4.0</id><updated>2026-11-26T08:00:00Z</updated><link rel="alternate" type="text/html" href="https://github.com/MohammadYounes/rtlcss/releases/tag/v4.4.0"/><title>v4.4.0</title><content type="html">Fixes</content></entry></feed>`;
  const a = parseFeed(atom)[0];
  assert.equal(a.date, "2026-11-26");
  assert.equal(a.url.split("/").pop(), "v4.4.0");
});

test("iCal parsing, country and local day", () => {
  const ics = "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART:20261212T200000Z\r\nUID:evt-1@events.lu.ma\r\nSUMMARY:[Dubai AI Hub] Agents\\, evals and you\r\nDESCRIPTION:Get up-to-date information at: https://luma.com/i0iu10c6\\n\\nAd\r\n dress:\\nDubai\r\nLOCATION:https://luma.com/event/evt-1\r\nGEO:25.19;55.24\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
  const [e] = parseIcs(ics);
  assert.equal(e.title, "[Dubai AI Hub] Agents, evals and you");
  assert.equal(e.url, "https://luma.com/i0iu10c6");
  assert.equal(countryOf(e.location, ["AE", "SA"], e.geo), "AE");
  assert.equal(localDay(e.startsAt, "AE"), "2026-12-13"); // 20:00 UTC = 00:00 next day in Dubai
  assert.equal(countryOf("Tel Aviv | Claude meetup", ["SA", "JO", "EG"], { lat: 32.08, lon: 34.78 }), "");
  assert.equal(countryOf("Riyadh Front", ["SA"]), "SA");
});

test("oneLine cuts long text at a word", () => {
  const s = oneLine("word ".repeat(100), 50);
  assert.ok(s.length <= 50 && s.endsWith("…"));
});
