// Load the Diwan index (index.json).
// Order:
// 1. DIWAN_INDEX_URL (env): a https URL or a file path.
// 2. ../index.json next to this package (when you run from a clone of the repo).
// 3. The public file on GitHub.
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const REMOTE_INDEX_URL = 'https://raw.githubusercontent.com/diwan-ai/diwan/main/index.json';
export const LOCAL_INDEX_PATH = fileURLToPath(new URL('../../index.json', import.meta.url));

async function fromUrl(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not fetch ${url}: HTTP ${res.status}`);
  return res.json();
}

async function fromFile(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

export async function loadIndex(env = process.env) {
  const override = env.DIWAN_INDEX_URL?.trim();
  let data;
  let source;
  if (override) {
    source = override;
    data = /^https?:\/\//i.test(override) ? await fromUrl(override) : await fromFile(path.resolve(override));
  } else if (await exists(LOCAL_INDEX_PATH)) {
    source = LOCAL_INDEX_PATH;
    data = await fromFile(LOCAL_INDEX_PATH);
  } else {
    source = REMOTE_INDEX_URL;
    data = await fromUrl(REMOTE_INDEX_URL);
  }
  if (!data || !Array.isArray(data.entries)) {
    throw new Error(`The index at ${source} has no "entries" list.`);
  }
  // `index` is the whole file: entries, companies, taxonomy, updates, countries.
  return { entries: data.entries, index: data, source };
}
