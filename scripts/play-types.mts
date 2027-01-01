/**
 * Reads how each club defends each kind of play from NBA.com and saves it as
 * real-play-type-defense.json. The updater calls `pullPlayTypes` once a day.
 * Run by hand, it fills whatever the saved file still lacks.
 *
 *   node --no-warnings --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/play-types.mts
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { nbaDir } from "../Website/src/data/dataPaths.ts";
import { duePlayTypes, mergePlayTypes, NBA_STATS_HEADERS, parsePlayTypes, playTypeUrl, type SavedPlayType } from "../Website/src/data/fixtures/nba/nbaPlayTypes.ts";

export const PLAY_TYPE_FILE = "real-play-type-defense.json";
const SEASONS = [2026, 2025, 2024];
const CURRENT = 2026;
const PAUSE_MS = 700;

/** Every table still due, asked one at a time. A refused answer keeps what was saved, and the first one that fails ends the run. */
export async function pullPlayTypes(saved: readonly SavedPlayType[], today: string): Promise<{ rows: SavedPlayType[]; read: number; left: number }> {
  let rows = [...saved];
  const due = duePlayTypes(saved, SEASONS, CURRENT, today);
  for (const [index, { season, playType }] of due.entries()) {
    try {
      const response = await fetch(playTypeUrl(season, playType), { headers: NBA_STATS_HEADERS, signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`status ${response.status}`);
      rows = mergePlayTypes(rows, parsePlayTypes(await response.json(), season, playType, today));
    } catch (error) {
      console.log(`Play types ${season} ${playType} kept as saved: ${error instanceof Error ? error.message : String(error)}.`);
      return { rows, read: index, left: due.length - index };
    }
    await new Promise((done) => setTimeout(done, PAUSE_MS));
  }
  return { rows, read: due.length, left: 0 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = resolve(nbaDir(), PLAY_TYPE_FILE);
  const saved = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as SavedPlayType[]) : [];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const { rows, read, left } = await pullPlayTypes(saved, today);
  if (read > 0) {
    writeFileSync(`${path}.part`, `${JSON.stringify(rows)}\n`);
    renameSync(`${path}.part`, path);
  }
  console.log(`Read ${read} tables, ${left} left. ${rows.length} rows saved.`);
  if (left > 0) process.exitCode = 1;
}
