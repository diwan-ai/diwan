// Machine Arabic for update items that have English only (mostly robot items).
// Runs on the founder's Mac once a week (~/.claude/diwan/translate-weekly.sh), not in CI.
// node scripts/updates/translate-local.mjs            -> translate with codex-ar and write the YAML files
// node scripts/updates/translate-local.mjs --dry-run  -> only print what it would translate
// Fail safe: if codex-ar fails or a file would break the schema, no file is changed.
// A single bad translation is skipped (the item stays English and is tried again next week).
// node scripts/updates/translate-local.mjs --export in.json      -> write the English texts that need Arabic (JSON key -> text)
// node scripts/updates/translate-local.mjs --answers out.json    -> use Arabic from this file (key -> Arabic), not codex-ar
//   (the cloud weekly task: Claude writes out.json with the glossary; the same checks run before any file is written)
// Env: CODEX_AR (path to codex-ar), DIWAN_GLOSSARY (path to ar-glossary.json).
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir, homedir } from "node:os";
import { spawnSync } from "node:child_process";
import YAML from "yaml";
import Ajv from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { FIELDS, findMissing, parseKey, checkArabic, applyArabic } from "./translate-lib.mjs";

const root = new URL("../..", import.meta.url).pathname;
const DRY = process.argv.includes("--dry-run");
const argAfter = (flag) => { const i = process.argv.indexOf(flag); return i > -1 ? process.argv[i + 1] : ""; };
const EXPORT = argAfter("--export");
const ANSWERS = argAfter("--answers");
const CONTEXT = "Diwan updates feed: AI tool releases, company news, events; Saudi MSA, short and factual; keep product, company and model names in Latin script";

// 1. Read every update item.
const files = [];
for (const kind of Object.keys(FIELDS)) {
  const dir = join(root, "updates", kind);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort()) {
    const path = join(dir, f);
    const text = readFileSync(path, "utf8");
    files.push({ kind, path, text, item: YAML.parse(text) });
  }
}
const missing = findMissing(files);
const keys = Object.keys(missing);
if (!keys.length) {
  console.log("translate-local: nothing to translate.");
  process.exit(0);
}
if (EXPORT) {
  writeFileSync(EXPORT, JSON.stringify(missing, null, 2) + "\n");
  console.log(`translate-local: exported ${keys.length} texts to ${EXPORT}.`);
  process.exit(0);
}
if (DRY) {
  console.log(`[dry run] translate-local: ${keys.length} texts would be translated:`);
  for (const k of keys) console.log(`  ${k}: ${missing[k]}`);
  process.exit(0);
}

// 2. Find the tools.
function findGlossary() {
  if (process.env.DIWAN_GLOSSARY) return process.env.DIWAN_GLOSSARY;
  for (let d = root; d !== dirname(d); d = dirname(d)) {
    const p = join(d, "tools", "ar-glossary.json");
    if (existsSync(p)) return p;
  }
  return "";
}
function fail(msg) {
  console.error(`translate-local: ERROR: ${msg}. No file was changed.`);
  process.exit(1);
}

let answers;
if (ANSWERS) {
  try { answers = JSON.parse(readFileSync(ANSWERS, "utf8")); } catch (e) { fail(`cannot read ${ANSWERS}: ${e.message}`); }
} else {
const codexAr = process.env.CODEX_AR || join(homedir(), ".claude/skills/codex-arabic/bin/codex-ar");
const glossary = findGlossary();
if (!existsSync(codexAr)) fail(`codex-ar not found at ${codexAr}`);
if (!glossary) fail("tools/ar-glossary.json not found (set DIWAN_GLOSSARY)");

// 3. One codex-ar call for all texts (JSON in, JSON out).
const tmp = mkdtempSync(join(tmpdir(), "diwan-translate-"));
let err = "";
try {
  const inp = join(tmp, "in.json");
  const out = join(tmp, "out.json");
  writeFileSync(inp, JSON.stringify(missing, null, 2));
  const r = spawnSync(codexAr, ["--context", CONTEXT, "--glossary", glossary, inp, out], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  process.stdout.write(r.stdout || "");
  process.stderr.write(r.stderr || "");
  if (r.error) err = `codex-ar did not start: ${r.error.message}`;
  else if (r.status !== 0) err = `codex-ar exited with ${r.status}`;
  else answers = JSON.parse(readFileSync(out, "utf8"));
} catch (e) {
  err = e.message;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
if (err) fail(err);
}

// 4. Check each text. An item is written only when all its missing fields pass.
const byFile = new Map(); // path -> { field: ar }
const bad = new Set();
for (const k of keys) {
  const { kind, id, field } = parseKey(k);
  const f = files.find((x) => x.kind === kind && x.item.id === id);
  if (answers[k] == null) { console.log(`  skip ${k}: no answer`); bad.add(f.path); continue; }
  const c = checkArabic(missing[k], answers[k], field);
  if (!c.ok) {
    console.log(`  skip ${k}: ${c.reason}`);
    bad.add(f.path);
    continue;
  }
  if (!byFile.has(f.path)) byFile.set(f.path, {});
  byFile.get(f.path)[field] = String(answers[k]).trim();
}
for (const p of bad) byFile.delete(p);

// 5. Build the new files in memory and check them against the schemas, then write them all.
const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const readSchema = (n) => JSON.parse(readFileSync(join(root, "schema", `${n}.schema.json`), "utf8"));
const eventSchema = readSchema("event");
ajv.addSchema(eventSchema);
const validate = { events: ajv.getSchema(eventSchema.$id), communities: ajv.compile(readSchema("community")), news: ajv.compile(readSchema("news")) };

const writes = [];
for (const [path, values] of byFile) {
  const f = files.find((x) => x.path === path);
  const text = applyArabic(f.text, values);
  const obj = YAML.parse(text);
  if (!validate[f.kind](obj)) fail(`${path}: ${ajv.errorsText(validate[f.kind].errors)}`);
  writes.push([path, text]);
}
for (const [path, text] of writes) writeFileSync(path, text);
console.log(`translate-local: wrote ${writes.length} items (${bad.size} skipped).`);
