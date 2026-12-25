import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { cbbDir } from "./dataPaths";
import { uniqueSavedCbbGames } from "./fixtures/cbb/savedCbb";
import { uniqueSavedCbbIds } from "./fixtures/cbb/savedCbbGoat";
import type { SavedCbb } from "./savedCbbLoad";

const FILES: readonly [keyof SavedCbb, string][] = [
  ["clubs", "clubs.json"],
  ["teams", "teams.json"],
  ["games", "games.json"],
  ["logs", "player-games.json"],
  ["standings", "standings.json"],
  ["polls", "polls.json"],
  ["odds", "odds.json"],
  ["openingOdds", "opening-odds.json"],
  ["props", "props.json"],
  ["plays", "plays.json"],
  ["teamIds", "team-ids.json"],
  ["gameIds", "game-ids.json"],
  ["playerIds", "player-ids.json"],
];

/** Write a whole college save as the JSON files the updater and the pages read. */
export function writeSavedCbbFiles(saved: SavedCbb, dir = cbbDir()): void {
  mkdirSync(dir, { recursive: true });
  const games = uniqueSavedCbbGames(saved.games);
  const ids = new Set(games.map((game) => game.id));
  const rows = { ...saved, games, gameIds: uniqueSavedCbbIds(saved.gameIds).filter((row) => ids.has(row.id)) };
  for (const [key, name] of FILES) {
    const path = resolve(dir, name);
    writeFileSync(`${path}.part`, `${JSON.stringify(rows[key])}\n`);
    renameSync(`${path}.part`, path);
  }
}

/** Write only the college props file, so a prop pull does not race the box pull. */
export function writeSavedCbbProps(props: SavedCbb["props"], dir = cbbDir()): void {
  mkdirSync(dir, { recursive: true });
  const path = resolve(dir, "props.json");
  writeFileSync(`${path}.part`, `${JSON.stringify(props)}\n`);
  renameSync(`${path}.part`, path);
}

export const CBB_SAVE_FILES = FILES.map(([, name]) => name);
