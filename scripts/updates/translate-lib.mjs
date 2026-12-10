// Helpers for scripts/updates/translate-local.mjs (machine Arabic for robot update items).
// Pure functions only: no files, no network. Tested in translate.test.mjs.
import YAML from "yaml";

// The text fields of each kind of update item (see schema/*.schema.json).
export const FIELDS = {
  news: ["title", "summary"],
  events: ["title", "summary"],
  communities: ["name", "summary"],
};

// The key we send to codex-ar: "<kind>/<id>#<field>".
export const keyOf = (kind, id, field) => `${kind}/${id}#${field}`;
export function parseKey(key) {
  const m = /^([a-z]+)\/([a-z0-9-]+)#([a-z]+)$/.exec(key);
  return m ? { kind: m[1], id: m[2], field: m[3] } : null;
}

/**
 * Finds the text fields that have English but no Arabic.
 * items: [{ kind, item }] (item = the parsed YAML object). Returns { "<key>": "English text" }.
 */
export function findMissing(items) {
  const out = {};
  for (const { kind, item } of items) {
    for (const field of FIELDS[kind] || []) {
      const t = item?.[field];
      if (!t || typeof t !== "object") continue;
      const en = String(t.en ?? "").trim();
      const ar = String(t.ar ?? "").trim();
      if (en && !ar) out[keyOf(kind, item.id, field)] = en;
    }
  }
  return out;
}

// Short words that may be translated (they are not names).
const NOT_NAMES = new Set(["AI", "LLM", "LLMs", "NLP", "API", "APIs", "TBA", "UAE", "KSA", "USA", "UK", "CEO", "Q&A"]);

/**
 * The names in an English text that must stay the same in the Arabic (Latin script):
 * words with a capital letter after the first letter (QCRI, NBrain, macOS), versions (1.2.0, v2),
 * repo or dataset paths (CAMeL-Lab/BAREC-X) and domains (nbra.in).
 */
export function namesIn(en) {
  const names = new Set();
  for (const raw of String(en).split(/\s+/)) {
    const w = raw.replace(/^[("'«\[]+|[)"'»\],:;!?.]+$/g, "").replace(/['’]s$/, ""); // TII's -> TII
    if (w.length < 2 || NOT_NAMES.has(w)) continue;
    if (/^v?\d+(\.\d+)+$/.test(w)) { names.add(w); continue; } // a version: 1.2.0
    if (!/[A-Za-z]/.test(w)) continue; // other numbers may be written in another way
    const capsInside = /[A-Z]/.test(w.slice(1));
    const digitsWithLetters = /\d/.test(w) && /[A-Za-z]/.test(w);
    const pathOrDomain = /[A-Za-z0-9]\/[A-Za-z0-9]/.test(w) || /[a-z0-9]\.[a-z]{2,}/i.test(w);
    if (capsInside || digitsWithLetters || pathOrDomain) names.add(w);
  }
  return [...names];
}

/**
 * Checks one machine translation. Returns { ok, reason }.
 * Rules: Arabic letters present, at most 2x the English length (and 400 chars), every name kept.
 * A name field (community name) may stay the same as the English when it is only a brand name.
 */
export function checkArabic(en, ar, field = "") {
  const a = String(ar ?? "").trim();
  const e = String(en ?? "").trim();
  if (!a) return { ok: false, reason: "empty" };
  if (field === "name" && a === e) return { ok: true, reason: "" };
  if (!/[؀-ۿ]/.test(a)) return { ok: false, reason: "no Arabic letters" };
  if (a.length > 2 * e.length) return { ok: false, reason: `too long (${a.length} > 2x ${e.length})` };
  if (a.length > 400) return { ok: false, reason: "longer than 400 characters" };
  const lost = namesIn(e).filter((n) => !a.includes(n));
  if (lost.length) return { ok: false, reason: `names lost: ${lost.join(", ")}` };
  return { ok: true, reason: "" };
}

/**
 * Writes the Arabic into one YAML file text and marks it ar_machine: true.
 * values: { field: "Arabic" }. Keeps the rest of the file as it is. Returns the new text.
 */
export function applyArabic(yamlText, values) {
  const doc = YAML.parseDocument(yamlText);
  for (const [field, ar] of Object.entries(values)) doc.setIn([field, "ar"], ar);
  doc.set("ar_machine", true);
  return doc.toString({ lineWidth: 0 });
}
