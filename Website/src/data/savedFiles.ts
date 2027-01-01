import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { nbaDir } from "./dataPaths";
import type { SavedNba } from "./savedNba";

const FILES: readonly [keyof SavedNba, string][] = [
  ["schedule", "real-schedule.json"],
  ["lines", "real-lines.json"],
  ["bdlLines", "real-bdl-lines.json"],
  ["logs", "real-player-games.json"],
  ["lineups", "real-lineups.json"],
  ["injuries", "real-injuries.json"],
  ["props", "real-props.json"],
  ["zones", "real-shot-zones.json"],
  ["averages", "real-team-averages.json"],
  ["advanced", "real-advanced.json"],
  ["tracking", "real-tracking.json"],
  ["standings", "real-standings.json"],
  ["gameIds", "real-game-ids.json"],
  ["rosters", "real-rosters.json"],
  ["playTypes", "real-play-type-defense.json"],
];

/** Write a whole save as the JSON files the updater and the pages read. */
export function writeSavedNbaFiles(saved: SavedNba, dir = nbaDir()): void {
  mkdirSync(dir, { recursive: true });
  for (const [key, name] of FILES) {
    const path = resolve(dir, name);
    writeFileSync(`${path}.part`, `${JSON.stringify(saved[key])}\n`);
    renameSync(`${path}.part`, path);
  }
}
