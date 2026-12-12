/**
 * One snapshot of upcoming NBA moneyline, spread and total.
 * Not imported by the website. Run once, then real-lines.json is the source.
 *
 *   node --experimental-strip-types scripts/pull-odds.mts
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { savedLinesFromEvents } from "../Website/src/data/fixtures/nba/realLines.ts";
import schedule from "../Website/src/data/fixtures/nba/real-schedule.json" with { type: "json" };
import { NBA_TEAMS } from "../Website/src/data/fixtures/nba/teams.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function readKey(): string {
  const text = readFileSync(resolve(root, ".env"), "utf8");
  const line = text.split("\n").find((entry) => entry.startsWith("ODDS_API_KEY="));
  const key = line?.slice("ODDS_API_KEY=".length).trim();
  if (!key) throw new Error("ODDS_API_KEY is missing from .env");
  return key;
}

const url = new URL("https://api.the-odds-api.com/v4/sports/basketball_nba/odds");
url.searchParams.set("apiKey", readKey());
url.searchParams.set("regions", "us");
url.searchParams.set("markets", "h2h,spreads,totals");
url.searchParams.set("oddsFormat", "american");

const response = await fetch(url);
if (!response.ok) {
  console.error(`Odds API responded ${response.status}`);
  process.exit(1);
}

const events: unknown = await response.json();
if (!Array.isArray(events)) {
  console.error("Odds API response was not a list of events");
  process.exit(1);
}

const rawDir = resolve(root, "vendor-samples/odds-api");
mkdirSync(rawDir, { recursive: true });
writeFileSync(resolve(rawDir, "upcoming-featured.json"), `${JSON.stringify(events, null, 2)}\n`);

const fresh = savedLinesFromEvents(events, schedule, NBA_TEAMS, new Date());
const out = resolve(root, "Website/src/data/fixtures/nba/real-lines.json");
const existing = JSON.parse(readFileSync(out, "utf8")) as { id: string; date: string }[];
const incoming = new Map(fresh.map((line) => [`${line.date}|${line.id}`, line]));
const kept = existing.filter((line) => !incoming.has(`${line.date}|${line.id}`));
const lines = [...kept, ...fresh].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
writeFileSync(out, `${JSON.stringify(lines, null, 2)}\n`);

const remaining = response.headers.get("x-requests-remaining");
console.log(`Saved ${fresh.length} current lines and kept ${kept.length} earlier ones. Requests remaining: ${remaining ?? "unknown"}.`);
