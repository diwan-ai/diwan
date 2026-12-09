// Builds every generated file from entries/**/*.yaml.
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
  ["list", "Other lists", "قوائم أخرى"],
];

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : d.name.endsWith(".yaml") ? [join(dir, d.name)] : []);
}

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(JSON.parse(readFileSync(join(root, "schema/entry.schema.json"), "utf8")));

const errors = [];
const seen = new Set();
const entries = walk(join(root, "entries")).map((file) => {
  const rel = file.slice(root.length);
  const e = YAML.parse(readFileSync(file, "utf8"));
  if (!validate(e)) errors.push(`${rel}: ${ajv.errorsText(validate.errors)}`);
  if (e.id !== basename(file, ".yaml")) errors.push(`${rel}: id must match the file name`);
  if (!rel.startsWith(`entries/${e.type}/`)) errors.push(`${rel}: must live in entries/${e.type}/`);
  if (seen.has(e.id)) errors.push(`${rel}: duplicate id ${e.id}`);
  seen.add(e.id);
  return e;
});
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
  out.push(ar ? "[English](CATALOG.md)" : "[العربية](CATALOG.ar.md)", "");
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
  return out.join("\n");
}

const files = {
  "index.json": JSON.stringify({ count: entries.length, entries }, null, 2) + "\n",
  "CATALOG.md": catalog("en"),
  "CATALOG.ar.md": catalog("ar"),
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
console.log(`${entries.length} entries OK${check ? "" : ", files written"}`);
