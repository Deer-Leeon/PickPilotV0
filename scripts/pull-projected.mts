/**
 * One night of projected lineups, asked again even when an empty page is
 * already on disk. The later line with the same key wins. Not imported by
 * the website. Writes only the lineup file.
 *
 *   node --experimental-strip-types scripts/pull-projected.mts
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { nextCursor, reduceGoat, type GoatPage } from "../Website/src/data/fixtures/nba/realGoat.ts";

const DATE = "2026-12-10";
const GAP_MS = 12_500;

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = resolve(root, "Website/src/data/fixtures/nba");
const checkpoint = resolve(root, "vendor-samples/balldontlie/pages.jsonl");

function readKey(): string {
  const text = readFileSync(resolve(root, ".env"), "utf8");
  const line = text.split("\n").find((entry) => entry.startsWith("BALLDONTLIE_API_KEY="));
  const key = line?.slice("BALLDONTLIE_API_KEY=".length).trim();
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing from .env");
  return key;
}

const key = readKey();

function projectedDateUrl(cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/projected_lineups");
  url.searchParams.append("dates[]", DATE);
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

const sleep = (ms: number) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));

let nextAt = 0;

async function call(url: string): Promise<unknown> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const wait = Math.max(0, nextAt - Date.now());
    if (wait > 0) await sleep(wait);
    nextAt = Date.now() + GAP_MS;
    const response = await fetch(url, { headers: { Authorization: key }, signal: AbortSignal.timeout(60_000) });
    if (response.status === 429) {
      const retry = Number(response.headers.get("retry-after"));
      const pause = Math.max(GAP_MS, Number.isFinite(retry) && retry > 0 ? retry * 1000 : 60_000);
      console.log(`Rate limit, waiting ${Math.round(pause / 1000)}s.`);
      nextAt = Date.now() + pause;
      continue;
    }
    if (response.status >= 500 && attempt < 5) {
      console.log(`Server ${response.status}, retrying.`);
      continue;
    }
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 180);
      throw new Error(`${response.status} ${new URL(url).pathname} ${detail}`);
    }
    return response.json();
  }
  throw new Error(`Gave up on ${new URL(url).pathname}`);
}

function rowCount(body: unknown): number {
  const data = typeof body === "object" && body !== null && "data" in body ? body.data : null;
  return Array.isArray(data) ? data.length : 0;
}

const pages: GoatPage[] = [];
let cursor: number | undefined;
for (let guard = 0; guard < 20; guard += 1) {
  const pageKey = `projected:date:${DATE}:${cursor ?? 0}`;
  const body = await call(projectedDateUrl(cursor));
  pages.push({ key: pageKey, kind: "projected", body });
  console.log(`${pageKey} ${rowCount(body)}`);
  const next = nextCursor(body);
  if (!next) break;
  cursor = next;
}

const rows = pages.reduce((sum, page) => sum + rowCount(page.body), 0);
if (rows === 0) {
  console.log(`BallDontLie returned no projected lineups for ${DATE}. Nothing was written.`);
  process.exit(0);
}

mkdirSync(dirname(checkpoint), { recursive: true });
for (const page of pages) appendFileSync(checkpoint, `${JSON.stringify(page)}\n`);

const saved = new Map<string, GoatPage>();
for (const line of readFileSync(checkpoint, "utf8").split("\n")) {
  if (!line) continue;
  const page = JSON.parse(line) as GoatPage;
  saved.set(page.key, page);
}

const snapshot = reduceGoat([...saved.values()], null);
const tonight = snapshot.lineups.filter((lineup) => lineup.date === DATE);
writeFileSync(resolve(fixtureDir, "real-lineups.json"), `${JSON.stringify(snapshot.lineups)}\n`);
console.log(`Wrote ${snapshot.lineups.length} lineups. ${tonight.length} are ${DATE}.`);
for (const lineup of tonight) {
  console.log(
    `${lineup.away}@${lineup.home} ${lineup.source} ${lineup.lineupStatus} away ${lineup.awayPlayers.length} home ${lineup.homePlayers.length}`,
  );
}
