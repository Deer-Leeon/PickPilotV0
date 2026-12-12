/**
 * Match every saved player to the public NBA roster once and write
 * Website/src/data/fixtures/nba/real-headshots.json.
 *
 * stats.nba.com does not answer from this network, so the roster is the
 * published copy of that index (PERSON_ID, display name, team) for the
 * current season and the one before it. The site never calls it.
 *
 * Run from the repo root: node --experimental-strip-types scripts/map-headshots.mts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { matchHeadshots, type IndexPerson, type SavedPerson } from "../Website/src/data/fixtures/nba/headshotMatch.ts";
import { NBA_HEADSHOT_IDS } from "../Website/src/data/fixtures/nba/headshots.ts";

const ROOT = new URL("..", import.meta.url);
const FIXTURES = new URL("Website/src/data/fixtures/nba/", ROOT);
const ROSTERS = [
  "https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_rosters/rosters_2026.csv",
  "https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_rosters/rosters_2027.csv",
];

interface GameRow {
  playerId: number;
  name: string;
  team: string;
  date: string;
}

interface LineupSide {
  playerId: number;
  name: string;
}

interface LineupRow {
  date: string;
  away: string;
  home: string;
  awayPlayers: LineupSide[];
  homePlayers: LineupSide[];
}

interface InjuryFile {
  entries: { playerId: number; name: string; team: string }[];
}

function teamAbbrs(): Map<string, string> {
  const text = readFileSync(new URL("teams.ts", FIXTURES), "utf8");
  const map = new Map<string, string>();
  for (const match of text.matchAll(/\["([A-Z]{3})", "[^"]+", "[^"]+", (\d+)/g)) {
    const abbr = match[1];
    const id = match[2];
    if (abbr && id) map.set(id, abbr);
  }
  return map;
}

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let cell = "";
  let row: string[] = [];
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"') quoted = text[index + 1] === '"';
      else cell += char;
      if (char === '"' && text[index + 1] === '"') index += 1;
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  const [header, ...body] = rows;
  if (!header) return [];
  return body
    .filter((entry) => entry.some((value) => value !== ""))
    .map((entry) => Object.fromEntries(header.map((name, index) => [name, entry[index] ?? ""])));
}

async function roster(url: string, abbrs: ReadonlyMap<string, string>): Promise<IndexPerson[]> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return parseCsv(await response.text()).flatMap((row) => {
    const nbaId = row.player_id?.trim();
    const name = row.player?.trim();
    if (!nbaId || !name) return [];
    return [{ nbaId, name, team: abbrs.get(row.team_id ?? "") ?? null }];
  });
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(new URL(name, FIXTURES), "utf8")) as T;
}

function savedPlayers(): SavedPerson[] {
  const people = new Map<string, SavedPerson & { date: string }>();
  const keep = (id: number, name: string, team: string | null, date: string) => {
    if (!name.trim()) return;
    const vendorId = String(id);
    const previous = people.get(vendorId);
    if (previous && previous.date >= date) return;
    people.set(vendorId, { vendorId, name, team, date });
  };

  for (const row of readJson<GameRow[]>("real-player-games.json")) keep(row.playerId, row.name, row.team, row.date);
  for (const lineup of readJson<LineupRow[]>("real-lineups.json")) {
    for (const player of lineup.awayPlayers) keep(player.playerId, player.name, lineup.away, lineup.date);
    for (const player of lineup.homePlayers) keep(player.playerId, player.name, lineup.home, lineup.date);
  }
  for (const entry of readJson<InjuryFile>("real-injuries.json").entries) keep(entry.playerId, entry.name, entry.team, "");

  return [...people.values()].map(({ vendorId, name, team }) => ({ vendorId, name, team }));
}

const abbrs = teamAbbrs();
const index = new Map<string, IndexPerson>();
for (const url of ROSTERS) {
  for (const person of await roster(url, abbrs)) index.set(person.nbaId, person);
}
const checked = Object.fromEntries(Object.entries(NBA_HEADSHOT_IDS).map(([name, id]) => [name, String(id)]));
const saved = savedPlayers();
const pairs = matchHeadshots(saved, [...index.values()], checked);
writeFileSync(new URL("real-headshots.json", FIXTURES), `${JSON.stringify(pairs, null, 2)}\n`);

const matched = new Set(pairs.map((pair) => pair.vendorId));
console.log(`saved ${saved.length}, roster ${index.size}, matched ${pairs.length}, initials ${saved.length - matched.size}`);
for (const name of ["Jayson Tatum", "Dillon Jones"]) {
  const rows = saved.filter((person) => person.name === name);
  console.log(
    name,
    rows.map((person) => `${person.vendorId}:${person.team}:${pairs.find((pair) => pair.vendorId === person.vendorId)?.nbaId ?? "none"}`).join(" "),
  );
}
