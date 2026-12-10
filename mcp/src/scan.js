// Load the newest Agent-Ready Index scan (data/scans/YYYY-MM.json in diwan-ai/agent-ready-index).
// Order:
// 1. ARI_SCAN_URL (env): a https URL or a file path to one scan file.
// 2. The GitHub contents API: list data/scans and take the newest file name.
// 3. If the API fails (for example its rate limit), try raw files for this month and the 11 months before.
// The result is kept in memory, so the network is used at most once per server run.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const SCAN_API = 'https://api.github.com/repos/diwan-ai/agent-ready-index/contents/data/scans';
export const SCAN_RAW = 'https://raw.githubusercontent.com/diwan-ai/agent-ready-index/main/data/scans';

const HEADERS = { 'User-Agent': 'diwan-mcp' };

async function getJson(url, fetchFn) {
  const res = await fetchFn(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function checkScan(data, source) {
  if (!data || !Array.isArray(data.orgs)) throw new Error(`The scan at ${source} has no "orgs" list.`);
  return { ...data, source };
}

// "2026-12" and the 11 months before it, newest first.
function recentMonths(now) {
  const out = [];
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  for (let i = 0; i < 12; i += 1) {
    out.push(d.toISOString().slice(0, 7));
    d.setUTCMonth(d.getUTCMonth() - 1);
  }
  return out;
}

export async function fetchLatestScan({ env = process.env, fetchFn = fetch, now = new Date() } = {}) {
  const override = env.ARI_SCAN_URL?.trim();
  if (override) {
    const data = /^https?:\/\//i.test(override)
      ? await getJson(override, fetchFn)
      : JSON.parse(await readFile(path.resolve(override), 'utf8'));
    return checkScan(data, override);
  }
  try {
    const list = await getJson(SCAN_API, fetchFn);
    const files = list.filter((f) => /^\d{4}-\d{2}\.json$/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name));
    if (files.length) {
      const last = files.at(-1);
      const url = last.download_url || `${SCAN_RAW}/${last.name}`;
      return checkScan(await getJson(url, fetchFn), url);
    }
  } catch {
    // Fall through to the raw files.
  }
  for (const month of recentMonths(now)) {
    const url = `${SCAN_RAW}/${month}.json`;
    const res = await fetchFn(url, { headers: HEADERS });
    if (res.ok) return checkScan(await res.json(), url);
  }
  throw new Error('No Agent-Ready scan found.');
}

/** A loader that fetches once and then returns the same scan. A failed load is tried again next time. */
export function scanLoader(options) {
  let promise;
  return () => {
    promise ??= fetchLatestScan(options).catch((err) => {
      promise = undefined;
      throw err;
    });
    return promise;
  };
}
