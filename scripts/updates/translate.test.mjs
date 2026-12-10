// Tests for the machine-Arabic helpers. No network and no codex call: small fixtures only.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import YAML from "yaml";
import { findMissing, keyOf, parseKey, namesIn, checkArabic, applyArabic } from "./translate-lib.mjs";

const robotNews = {
  id: "hf-qcri-m2cqa-s", kind: "release",
  title: { ar: "", en: "QCRI publishes M2CQA-S on Hugging Face" },
  summary: { ar: "", en: "New dataset QCRI/M2CQA-S on Hugging Face, tagged Arabic." },
  origin: "robot",
};
const seedNews = {
  id: "jais-voice-1-2-0", kind: "release",
  title: { ar: "Jais Voice 1.2.0: إملاء صوتي", en: "Jais Voice 1.2.0: local voice dictation" },
  summary: { ar: "نص عربي", en: "English text" },
  origin: "seed",
};
const community = { id: "oall", name: { ar: "", en: "OALL" }, summary: { ar: "مجتمع", en: "A community" } };

test("findMissing returns only fields with English and no Arabic", () => {
  const got = findMissing([
    { kind: "news", item: robotNews },
    { kind: "news", item: seedNews },
    { kind: "communities", item: community },
  ]);
  assert.deepEqual(got, {
    "news/hf-qcri-m2cqa-s#title": "QCRI publishes M2CQA-S on Hugging Face",
    "news/hf-qcri-m2cqa-s#summary": "New dataset QCRI/M2CQA-S on Hugging Face, tagged Arabic.",
    "communities/oall#name": "OALL",
  });
});

test("findMissing treats spaces as empty and skips unknown kinds", () => {
  const item = { id: "x-1", title: { ar: "  ", en: "Title here" }, summary: { ar: "عربي", en: "Text" } };
  assert.deepEqual(findMissing([{ kind: "events", item }]), { "events/x-1#title": "Title here" });
  assert.deepEqual(findMissing([{ kind: "other", item }]), {});
});

test("keys go both ways", () => {
  assert.deepEqual(parseKey(keyOf("events", "abc-2027", "summary")), { kind: "events", id: "abc-2027", field: "summary" });
  assert.equal(parseKey("bad key"), null);
});

test("namesIn finds names, versions, paths and domains", () => {
  assert.deepEqual(namesIn("QCRI publishes M2CQA-S on Hugging Face"), ["QCRI", "M2CQA-S"]);
  assert.deepEqual(namesIn("New dataset CAMeL-Lab/BAREC-X, tagged Arabic."), ["CAMeL-Lab/BAREC-X"]);
  assert.deepEqual(namesIn("How NBrain (nbra.in) shipped ZATCA on macOS 1.2.0"), ["NBrain", "nbra.in", "ZATCA", "macOS", "1.2.0"]);
  assert.deepEqual(namesIn("AI and LLMs in 2026, Ep 03"), []);
});

test("checkArabic accepts a good translation", () => {
  assert.deepEqual(checkArabic("QCRI publishes M2CQA-S on Hugging Face", "QCRI ينشر M2CQA-S على Hugging Face"), { ok: true, reason: "" });
});

test("checkArabic rejects empty, English-only, too long and lost names", () => {
  assert.equal(checkArabic("Some text", "").ok, false);
  assert.match(checkArabic("Some text here", "Some text here").reason, /no Arabic/);
  assert.match(checkArabic("QCRI news", "أخبار QCRI ".repeat(5)).reason, /too long/);
  assert.match(checkArabic("QCRI publishes M2CQA-S", "ينشر معهد قطر مجموعة بيانات جديدة").reason, /names lost: QCRI, M2CQA-S/);
});

test("checkArabic lets a community name stay a Latin brand name", () => {
  assert.equal(checkArabic("OALL", "OALL", "name").ok, true);
  assert.equal(checkArabic("OALL", "OALL", "summary").ok, false);
});

test("applyArabic writes the Arabic, marks ar_machine and keeps the rest", () => {
  const text = YAML.stringify(robotNews, { lineWidth: 0 });
  const out = applyArabic(text, { title: "QCRI ينشر M2CQA-S على Hugging Face" });
  const obj = YAML.parse(out);
  assert.equal(obj.title.ar, "QCRI ينشر M2CQA-S على Hugging Face");
  assert.equal(obj.title.en, robotNews.title.en);
  assert.equal(obj.summary.ar, "");
  assert.equal(obj.ar_machine, true);
  assert.equal(obj.origin, "robot");
  assert.ok(out.startsWith("id: hf-qcri-m2cqa-s\n"));
});

test("namesIn drops an English possessive 's", () => {
  assert.ok(namesIn("Discover TII's Falcon-ASR models").includes("TII"));
  assert.ok(!namesIn("Discover TII's Falcon-ASR models").includes("TII's"));
});
