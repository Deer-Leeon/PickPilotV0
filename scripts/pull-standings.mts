/**
 * One snapshot of NBA regular-season standings.
 * Not imported by the website. Run once a day, then real-standings.json is the source.
 *
 *   node --experimental-strip-types scripts/pull-standings.mts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { savedStandingsFromResponse } from "../Website/src/data/fixtures/nba/realStandings.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SEASON = 2026;
const out = resolve(root, "Website/src/data/fixtures/nba/real-standings.json");

function readKey(): string {
  const text = readFileSync(resolve(root, ".env"), "utf8");
  const line = text.split("\n").find((entry) => entry.startsWith("BALLDONTLIE_API_KEY="));
  const key = line?.slice("BALLDONTLIE_API_KEY=".length).trim();
  if (!key) throw new Error("BALLDONTLIE_API_KEY is missing from .env");
  return key;
}

const url = new URL("https://api.balldontlie.io/nba/v1/standings");
url.searchParams.set("season", String(SEASON));

const response = await fetch(url, { headers: { Authorization: readKey() }, signal: AbortSignal.timeout(60_000) });
if (!response.ok) {
  console.error(`Standings responded ${response.status}`);
  process.exit(1);
}

const payload: unknown = await response.json();
const rows = savedStandingsFromResponse(payload, SEASON);
if (rows.length === 0) {
  console.error("Standings response had no clubs");
  process.exit(1);
}

writeFileSync(out, `${JSON.stringify(rows, null, 2)}\n`);
console.log(`Saved ${rows.length} standings.`);
