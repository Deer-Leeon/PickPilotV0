/**
 * Adds steals, blocks and the first two quarters to the saved box scores, and
 * the added prop stats to this season's past games. Safe to stop and run again.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/fill-nba-stats.mts
 *   … fill-nba-stats.mts --stats   box scores only
 *   … fill-nba-stats.mts --stats 2024   2024-25 box scores only
 *   … fill-nba-stats.mts --props   props only
 */
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { nbaDir, readSecret } from "../Website/src/data/dataPaths.ts";
import type { SavedGameId, SavedPlayerGame } from "../Website/src/data/fixtures/nba/realGoat.ts";
import { bookProps, propsUrl, shownProps, type SavedProp } from "../Website/src/data/fixtures/nba/realGoatFeeds.ts";
import { addBackfilledProps, gamesToBackfill } from "../Website/src/data/nbaPropFill.ts";
import { fetchNightStats, fillStats, needsFullStats, nightsToFill } from "../Website/src/data/nbaStatFill.ts";

const key = readSecret("BALLDONTLIE_API_KEY");
if (!key) throw new Error("BALLDONTLIE_API_KEY is missing");
const SEASON = 2026;
const WORKERS = 6;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function get(url: string): Promise<unknown | null> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { Authorization: key }, signal: AbortSignal.timeout(60_000) });
      if (response.status === 429) {
        await sleep(15_000);
        continue;
      }
      if (response.status >= 500) {
        await sleep(2_000);
        continue;
      }
      if (response.status === 401) throw new Error("BallDontLie refused the key.");
      if (!response.ok) {
        console.log(`${response.status} ${new URL(url).pathname}`);
        return null;
      }
      return await response.json();
    } catch (error) {
      if ((error as Error).message.includes("refused the key")) throw error;
      await sleep(2_000);
    }
  }
  return null;
}

const read = <T,>(name: string): T => JSON.parse(readFileSync(resolve(nbaDir(), name), "utf8")) as T;
function write(name: string, value: unknown): void {
  const path = resolve(nbaDir(), name);
  writeFileSync(`${path}.part`, `${JSON.stringify(value)}\n`);
  renameSync(`${path}.part`, path);
}

async function each<T>(items: readonly T[], work: (item: T) => Promise<void>, save: () => void): Promise<void> {
  let next = 0;
  let done = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    while (next < items.length) {
      await work(items[next++]!);
      done += 1;
      if (done % 25 === 0) {
        save();
        console.log(`${done} of ${items.length}`);
      }
    }
  }));
  save();
}

const ids = read<SavedGameId[]>("real-game-ids.json");

if (!process.argv.includes("--props")) {
  let rows = read<SavedPlayerGame[]>("real-player-games.json");
  const open = new Set(ids.filter((game) => game.state !== "final").map((game) => `${game.date}|${game.away}|${game.home}`));
  const seasonFill = process.argv.includes("2024") ? 2024 : null;
  const nights = nightsToFill(rows, open).filter((date) => seasonFill === null || rows.some((row) => row.date === date && row.season === seasonFill));
  console.log(`Filling ${nights.length} nights.`);
  let filled = 0;
  const rejected: string[] = [];
  const failed: string[] = [];
  await each(nights, async (date) => {
    const stats = await fetchNightStats(get, date, needsFullStats(rows, date));
    if (!stats) {
      failed.push(date);
      return;
    }
    const result = fillStats(rows, stats);
    rows = result.rows;
    filled += result.filled;
    rejected.push(...result.rejected);
  }, () => write("real-player-games.json", rows));
  console.log(`Filled ${filled} rows. Quarters left out for ${rejected.length} games${rejected.length ? `: ${rejected.join(" ")}` : ""}. No answer for ${failed.length} nights ${failed.join(" ")}`);
}

if (!process.argv.includes("--stats")) {
  let props = read<SavedProp[]>("real-props.json");
  const games = gamesToBackfill(ids, props, SEASON);
  console.log(`Adding opening props for ${games.length} games.`);
  let added = 0;
  let failed = 0;
  await each(games, async (game) => {
    const body = await get(propsUrl(game.vendorId, true));
    if (body === null) {
      failed += 1;
      return;
    }
    const before = props.length;
    props = addBackfilledProps(props, shownProps(bookProps([{ key: `props:opening:${game.vendorId}`, kind: "props", body }], [game])));
    added += props.length - before;
  }, () => write("real-props.json", props));
  console.log(`Added ${added} props. No answer for ${failed} games.`);
}
