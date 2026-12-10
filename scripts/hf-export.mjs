// Write hf/entries.jsonl from index.json, for the Hugging Face dataset copy.
import { readFileSync, writeFileSync } from "node:fs";
const { entries } = JSON.parse(readFileSync("index.json", "utf8"));
writeFileSync("hf/entries.jsonl", entries.map((e) => JSON.stringify(e)).join("\n") + "\n");
console.log(`${entries.length} entries written to hf/entries.jsonl`);
