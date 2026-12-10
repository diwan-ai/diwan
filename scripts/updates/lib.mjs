// Pure helpers for the updates robot. No network here, so the tests can run offline.
// collect.mjs fetches the sources and uses these helpers to decide what to publish.

const DAY = 86400000;

/** Lower case, and make Arabic forgiving: no tashkeel or tatweel, one alef form, ة -> ه, ى -> ي. */
export function norm(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Does the text hold one of the words? Words match on word edges (Latin) or as part of a word (Arabic). */
export function hasWord(text, words) {
  const t = norm(text);
  return words.some((w) => {
    const n = norm(w);
    if (/[؀-ۿ]/.test(n)) return t.includes(n);
    return new RegExp(`(^|[^a-z0-9])${esc(n)}([^a-z0-9]|$)`).test(t);
  });
}

/** A short, safe id part: "v1.1.0-beta" -> "v1-1-0-beta". */
export function slug(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The stable id of a robot item: <source>-<version or guid>, at most 96 characters. */
export function buildId(sourceId, versionOrGuid) {
  const id = `${slug(sourceId)}-${slug(versionOrGuid)}`.replace(/-+/g, "-").replace(/-$/, "");
  if (id.length <= 96) return id;
  // Too long: keep the start and add a short hash, so two long ids never clash.
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `${id.slice(0, 88).replace(/-$/, "")}-${h.toString(36).slice(0, 6)}`;
}

/** Is this version a pre-release? (-rc, -beta, nightly, ... and Python style 0.4.0a1, 2.0rc1). */
export function isPrerelease(version, filters) {
  const v = String(version || "").toLowerCase();
  if (!v) return false;
  if ((filters?.drop?.prerelease || []).some((w) => v.includes(w.toLowerCase()))) return true;
  return /\d(a|b|rc|dev)\d*$/.test(v);
}

/** Does a registry name match the watch list? Exact name, or "namespace/*". Returns the watch row or null. */
export function watchMatch(name, watch) {
  for (const w of watch || []) {
    if (w.name === name) return w;
  }
  for (const w of watch || []) {
    if (w.name.endsWith("/*") && name.startsWith(w.name.slice(0, -1))) return w;
  }
  return null;
}

const daysBetween = (a, b) => Math.abs(new Date(a) - new Date(b)) / DAY;

/**
 * Decide if one candidate item may be published.
 * item: { title, summary, version, date, prerelease, langTags, pipelineTag, hfId, hfType, watch }
 * source: the row from updates/sources.yaml. Returns { keep, reason }.
 */
export function decide(item, source, filters, today) {
  const text = `${item.title || ""} ${item.summary || ""}`;
  const d = filters.drop;
  if (!item.date) return { keep: false, reason: "no date" };
  if (daysBetween(item.date, today) > filters.max_age_days || item.date > today) return { keep: false, reason: "too old (or in the future)" };
  if ((item.prerelease || isPrerelease(item.version, filters)) && !source.prereleases) return { keep: false, reason: "pre-release" };
  if (item.hfId && d.format_copy_suffix.some((s) => item.hfId.toLowerCase().endsWith(s.toLowerCase()))) return { keep: false, reason: "format copy" };
  if (hasWord(text, d.off_topic)) return { keep: false, reason: "off topic" };
  // A release whose short notes only talk about chores (bump, deps, ci ...).
  const notes = item.summary || item.title || "";
  if (hasWord(notes, d.chore) && norm(notes).split(/\s+/).length < 12) return { keep: false, reason: "chore" };
  if (source.kind === "rss" || source.kind === "sitemap") {
    const t = norm(item.title).trim();
    const launch = hasWord(item.title, d.launch_words);
    if (!launch && d.marketing_title_start.some((w) => t.startsWith(norm(w)))) return { keep: false, reason: "marketing title" };
    if (!launch && hasWord(item.title, d.people_news)) return { keep: false, reason: "people or funding news" };
    if (!launch && source.launch_only) return { keep: false, reason: "not a launch post (launch_only source)" };
  }
  const region = hasWord(text, [...filters.region.en, ...filters.region.ar]) || (item.langTags || []).some((l) => filters.region.lang_tags.includes(l));
  const agentic = hasWord(text, [...filters.agentic.en, ...filters.agentic.ar]);

  // Hugging Face: only the model kinds that matter, or anything with Arabic.
  if (source.kind === "huggingface_org") {
    const ar = (item.langTags || []).some((l) => filters.region.lang_tags.includes(l)) || /arab|ara[a-z]*[-_]/i.test(item.hfId || "");
    if ((filters.hf_skip_words || []).some((w) => norm(item.hfId || "").split(/[/_.-]/).includes(w))) return { keep: false, reason: "helper repo (test, samples, results ...)" };
    if (item.hfType === "dataset") return ar ? { keep: true, reason: "listed company, Arabic dataset" } : { keep: false, reason: "dataset without Arabic" };
    if (filters.hf_pipeline_tags.includes(item.pipelineTag) || ar) return { keep: true, reason: "listed company, model" };
    return { keep: false, reason: "model kind not watched" };
  }
  // MCP Registry: every server is agentic. A namespace watch ("org/*") also needs a region word.
  if (source.kind === "mcp_registry") {
    if (!item.watch) return { keep: false, reason: "not in the watch list" };
    if (item.watch.name.endsWith("/*") && !item.watch.entry && !region) return { keep: false, reason: "namespace server without a region word" };
    return { keep: true, reason: "watched registry name" };
  }
  // A. A source of a listed entry: always relevant.
  if (source.entry) return { keep: true, reason: "listed entry" };
  // Strong words for big mixed sources.
  if (filters.strong.sources.includes(source.id) && !hasWord(text, filters.strong.words)) return { keep: false, reason: "no strong word" };
  if (filters.region_required_sources.includes(source.id) && !region) return { keep: false, reason: "no region word" };
  // B. A listed company or community: needs an agentic word. C. Anything else: region and agentic.
  if (source.company || source.community) return agentic ? { keep: true, reason: "listed company + agentic" } : { keep: false, reason: "no agentic word" };
  return region && agentic ? { keep: true, reason: "region + agentic" } : { keep: false, reason: "not region + agentic" };
}

/** The rate-limit key of an item: its source, and for the registry also the watched name. */
export function rateKey(item, watch) {
  if (item.source === "mcp-registry-official") {
    const name = item.registryName || decodeURIComponent(item.url?.match(/\/servers\/([^/]+)\/versions/)?.[1] || "");
    const w = watchMatch(name, watch);
    return `${item.source}|${w ? w.name : name}`;
  }
  return item.source || "";
}

/** Drop candidates we already have: same id, or same url + version. Also one company update per company per
 *  day: a blog post and a press release about the same launch count once (the first source in sources.yaml wins). */
export function dedupe(candidates, existing) {
  const dayKey = (x) => (x.kind === "company-update" && x.company ? `${x.company}#${x.date}` : "");
  const days = new Set(existing.map(dayKey).filter(Boolean));
  const ids = new Set(existing.map((x) => x.id));
  const keys = new Set(existing.map((x) => `${x.url}#${x.version || ""}`));
  const urls = new Set(existing.filter((x) => !x.version).map((x) => x.url));
  const out = [];
  for (const c of candidates) {
    const key = `${c.url}#${c.version || ""}`;
    // A seed item without a version owns its url (a release page is one release).
    const sameUrl = urls.has(c.url) && !/\/versions$/.test(c.url);
    if (ids.has(c.id) || keys.has(key) || sameUrl || (dayKey(c) && days.has(dayKey(c)))) continue;
    if (dayKey(c)) days.add(dayKey(c));
    ids.add(c.id);
    keys.add(key);
    out.push(c);
  }
  return out;
}

/**
 * Rate limit: at most 1 item per rate key in any 7 days (keep the newest), and at most maxPerRun new items.
 * existing items count too: a source that published 3 days ago waits.
 */
export function rateLimit(candidates, existing, { perSourceDays = 7, maxPerRun = 15, watch = [] } = {}) {
  const last = new Map();
  for (const x of existing) {
    const k = rateKey(x, watch);
    if (!last.has(k) || last.get(k) < x.date) last.set(k, x.date);
  }
  const sorted = [...candidates].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const out = [];
  const taken = new Set();
  for (const c of sorted) {
    const k = rateKey(c, watch);
    if (taken.has(k)) continue;
    // Never publish an item older than what we have, and wait perSourceDays after the last one.
    if (last.has(k) && (c.date <= last.get(k) || daysBetween(last.get(k), c.date) < perSourceDays)) continue;
    taken.add(k);
    out.push(c);
    if (out.length >= maxPerRun) break;
  }
  return out;
}

/** Should a community be marked inactive? Only when the newest activity we know is older than the limit. */
export function isInactive(activityDate, today, days = 183) {
  return Boolean(activityDate) && daysBetween(activityDate, today) > days && activityDate < today;
}

// ---------- tiny feed parsers ----------

const unxml = (s) => String(s || "")
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0*39;/g, "'").replace(/&amp;/g, "&");
const tag = (xml, name) => xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"))?.[1];

/** Plain text from HTML or markdown, one line. */
export function plain(s) {
  return unxml(unxml(s))
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** RSS 2.0 or Atom -> [{ title, url, date (YYYY-MM-DD), summary, guid }]. */
export function parseFeed(xml) {
  const items = [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].map((m) => m[0]);
  const entries = items.length ? [] : [...xml.matchAll(/<entry[\s>][\s\S]*?<\/entry>/gi)].map((m) => m[0]);
  const out = [];
  for (const it of items) {
    const date = new Date(unxml(tag(it, "pubDate") || tag(it, "dc:date") || ""));
    out.push({
      title: plain(tag(it, "title")),
      url: unxml(tag(it, "link") || "").trim(),
      date: isNaN(date) ? "" : date.toISOString().slice(0, 10),
      summary: plain(tag(it, "description") || tag(it, "content:encoded") || ""),
      guid: plain(tag(it, "guid") || tag(it, "link") || ""),
    });
  }
  for (const it of entries) {
    const date = new Date(unxml(tag(it, "published") || tag(it, "updated") || ""));
    const link = it.match(/<link[^>]*href="([^"]+)"/i)?.[1] || "";
    out.push({
      title: plain(tag(it, "title")),
      url: unxml(link),
      date: isNaN(date) ? "" : date.toISOString().slice(0, 10),
      summary: plain(tag(it, "content") || tag(it, "summary") || ""),
      guid: plain(tag(it, "id") || link),
    });
  }
  return out;
}

/** sitemap.xml -> [{ loc, lastmod (YYYY-MM-DD or "") }]. Reads <url> rows only (not a sitemap index). */
export function parseSitemap(xml) {
  return [...String(xml).matchAll(/<url>([\s\S]*?)<\/url>/gi)].map((m) => ({
    loc: unxml(tag(m[1], "loc") || "").trim(),
    lastmod: pageDate(tag(m[1], "lastmod") || ""),
  })).filter((r) => r.loc);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** A date as YYYY-MM-DD, from "2026-12-07T08:37:14+0000", "6 Oct 2026" or "Oct 6, 2026". "" when unknown. */
export function pageDate(s) {
  const t = String(s || "").trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})$/) || t.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (!m) return "";
  const [d, mon] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
  const i = MONTHS.indexOf(mon.toLowerCase());
  return i < 0 ? "" : `${m[3]}-${String(i + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
}

/** A news page -> { title, summary, date }. Uses og:title, the meta description, and the published date
 *  (article:published_time, else JSON-LD datePublished). No published date -> date "" (the item is dropped). */
export function parsePage(html) {
  const meta = (key) => {
    const re = new RegExp(`<meta\\s(?:[^>"']|"[^"]*"|'[^']*')*?(?:property|name)=["']${key}["'](?:[^>"']|"[^"]*"|'[^']*')*>`, "i");
    return unxml(html.match(re)?.[0].match(/content=(["'])([\s\S]*?)\1/i)?.[2] || "");
  };
  const title = meta("og:title") || plain(tag(html, "title") || "");
  const summary = meta("og:description") || meta("description");
  const date = pageDate(meta("article:published_time") || html.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1] || "");
  return { title: plain(title), summary: plain(summary), date };
}

/** iCal -> [{ uid, title, starts, ends, location, description, url }]. Dates are YYYY-MM-DD. */
export function parseIcs(text) {
  const lines = String(text).replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "").split(/\r?\n/);
  const out = [];
  let ev = null;
  const day = (v) => {
    const m = v.match(/^(\d{4})(\d{2})(\d{2})/);
    return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
  };
  const val = (v) => v.replace(/\\n/g, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") ev = {};
    else if (line === "END:VEVENT") { if (ev) out.push(ev); ev = null; }
    else if (ev) {
      const i = line.indexOf(":");
      if (i < 0) continue;
      const key = line.slice(0, i).split(";")[0].toUpperCase();
      const v = line.slice(i + 1);
      if (key === "UID") ev.uid = v;
      else if (key === "SUMMARY") ev.title = val(v);
      else if (key === "DTSTART") ev.starts = day(v);
      else if (key === "DTEND") ev.ends = day(v);
      else if (key === "LOCATION") ev.location = val(v);
      else if (key === "DESCRIPTION") ev.description = val(v);
      else if (key === "URL") ev.url = v;
      else if (key === "GEO") {
        const [lat, lon] = v.split(";").map(Number);
        if (Number.isFinite(lat) && Number.isFinite(lon)) ev.geo = { lat, lon };
      }
      if (key === "DTSTART") ev.startsAt = v;
    }
  }
  for (const e of out) {
    if (!e.url) e.url = e.description?.match(/https:\/\/(?:lu\.ma|luma\.com)\/[A-Za-z0-9_-]+/)?.[0] || "";
    if (e.ends && e.ends <= e.starts) delete e.ends;
  }
  return out;
}

// Country names used to find the country of an event location (Luma gives a free text address).
export const COUNTRY_WORDS = {
  AE: ["united arab emirates", "uae", "dubai", "abu dhabi", "sharjah", "الإمارات", "دبي", "أبوظبي"],
  SA: ["saudi arabia", "riyadh", "jeddah", "dammam", "khobar", "السعودية", "الرياض", "جدة"],
  QA: ["qatar", "doha", "قطر", "الدوحة"],
  KW: ["kuwait", "الكويت"],
  BH: ["bahrain", "manama", "البحرين"],
  OM: ["oman", "muscat", "عمان", "مسقط"],
  EG: ["egypt", "cairo", "alexandria", "giza", "مصر", "القاهرة"],
  JO: ["jordan", "amman", "الأردن"],
  LB: ["lebanon", "beirut", "لبنان", "بيروت"],
  MA: ["morocco", "casablanca", "rabat", "marrakech", "المغرب", "الدار البيضاء"],
  TN: ["tunisia", "tunis", "تونس"],
  DZ: ["algeria", "algiers", "الجزائر"],
};

// Rough boxes [south, west, north, east] around each country. Small countries first, so they win over big neighbours.
const COUNTRY_BOXES = [
  ["BH", [25.5, 50.3, 26.4, 50.9]],
  ["QA", [24.4, 50.7, 26.2, 51.7]],
  ["KW", [28.5, 46.5, 30.1, 48.5]],
  ["LB", [33.05, 35.1, 34.7, 36.7]],
  ["AE", [22.6, 51.5, 26.1, 56.4]],
  ["JO", [29.2, 35.5, 33.4, 39.3]],
  ["OM", [16.6, 52.0, 26.4, 59.9]],
  ["EG", [22.0, 24.7, 29.5, 36.9]],
  ["EG", [29.5, 24.7, 31.7, 34.2]],
  ["TN", [30.2, 7.5, 37.6, 11.6]],
  ["MA", [27.6, -13.2, 35.95, -1.0]],
  ["DZ", [19.0, -8.7, 37.1, 12.0]],
  ["SA", [16.3, 34.5, 28.0, 55.7]],
  ["SA", [28.0, 36.5, 32.2, 55.7]],
];

// Places that sit inside the rough boxes above but are not in an allowed country. A match means "no country".
const OUTSIDE_PLACES = ["israel", "tel aviv", "tel-aviv", "jerusalem", "haifa", "herzliya", "beersheba", "eilat"];

/** The country code of an event (from its GEO point, else its location text), limited to the allowed codes, or "". */
export function countryOf(location, allowed, geo) {
  const ok = (code) => !allowed || allowed.includes(code);
  if (hasWord(location || "", OUTSIDE_PLACES)) return "";
  if (geo) {
    for (const [code, [s, w, n, e]] of COUNTRY_BOXES) {
      if (ok(code) && geo.lat >= s && geo.lat <= n && geo.lon >= w && geo.lon <= e) return code;
    }
  }
  for (const code of allowed || Object.keys(COUNTRY_WORDS)) {
    if (hasWord(location || "", COUNTRY_WORDS[code] || [])) return code;
  }
  return "";
}

// Hours ahead of UTC, to turn an iCal UTC time into the local day of the event.
const UTC_OFFSET = { AE: 4, OM: 4, SA: 3, QA: 3, KW: 3, BH: 3, JO: 3, IQ: 3, EG: 2, LB: 2, MA: 1, TN: 1, DZ: 1 };

/** The local day (YYYY-MM-DD) of an iCal DTSTART value such as 20261212T180000Z. */
export function localDay(dt, country) {
  const m = String(dt || "").match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?/);
  if (!m) return "";
  if (!m[4] || m[7] !== "Z") return `${m[1]}-${m[2]}-${m[3]}`;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + (UTC_OFFSET[country] ?? 3) * 3600000;
  return new Date(t).toISOString().slice(0, 10);
}

/** One short line (at most max characters) from a longer text. */
export function oneLine(text, max = 200) {
  const t = plain(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).replace(/[,;:.]$/, "")}…`;
}
