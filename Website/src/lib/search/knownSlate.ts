/** A known night for the search tests. No page loads this file. */
import type { GameStatus, StatId, Team } from "@/data/types";
import type { BoardRow, BoardView } from "@/lib/research/broadcast/playerBoard";
import type { ColumnGame } from "@/lib/research/broadcast/playersColumn";
import type { SearchPlayer } from "./catalog";
import { packAppearances, type RosteredGame } from "./searchTarget";
import { buildSlateIndex } from "./slateIndex";
import type { SlateContext } from "./slateSearch";

export const DATE = "2026-12-09"; // a Wednesday

function team(id: string, city: string, nickname: string): Team {
  return { id, leagueId: "nba", abbr: id.toUpperCase(), city, nickname, fullName: `${city} ${nickname}`, color: "", logoKey: null, venue: null };
}

export const teams = [
  team("bos", "Boston", "Celtics"),
  team("chi", "Chicago", "Bulls"),
  team("den", "Denver", "Nuggets"),
  team("lal", "Los Angeles", "Lakers"),
  team("sas", "San Antonio", "Spurs"),
  team("okc", "Oklahoma City", "Thunder"),
  team("mil", "Milwaukee", "Bucks"),
  team("gsw", "Golden State", "Warriors"),
  team("nyk", "New York", "Knicks"),
  team("phi", "Philadelphia", "76ers"),
];
const club = (id: string) => teams.find((entry) => entry.id === id)!;
const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");

type Seat = [name: string, teamId: string, position: string, minutes: number, hits?: number];
const seats: Seat[] = [
  ["Jayson Tatum", "bos", "SF", 36, 8],
  ["Jaylen Brown", "bos", "SG", 34, 5],
  ["Derrick White", "bos", "PG", 33, 9],
  ["Neemias Queta Jr.", "bos", "C", 22],
  ["Coby White", "chi", "PG", 30, 4],
  ["Nikola Vucevic", "chi", "C", 31, 6],
  ["Nikola Jokic", "den", "C", 35, 7],
  ["Bruce Brown", "den", "SG", 20, 3],
  ["Luka Doncic", "lal", "PG", 36, 6],
  ["Bronny James", "lal", "SG", 6],
  ["De'Aaron Fox", "sas", "PG", 31],
  ["Victor Wembanyama", "sas", "C", 30],
  ["Shai Gilgeous-Alexander", "okc", "PG", 34],
  ["Giannis Antetokounmpo", "mil", "PF", 32],
  ["Stephen Curry", "gsw", "PG", 31],
  ["Karl-Anthony Towns", "nyk", "C", 33],
  ["LeBron James", "phi", "SF", 33],
  ["Retired Brown", "phi", "G", 10],
];

const view = (stat: StatId, line: number | null, hits = 0): BoardView => ({
  stat,
  line,
  overPrice: null,
  grade: null,
  hits: line === null ? null : hits,
  total: line === null ? null : 10,
  rate: line === null ? null : hits / 10,
  bars: Array.from({ length: 10 }, () => [0.5, 1] as const),
  defenseRank: null,
});

function tile(away: string, home: string, status: GameStatus): ColumnGame {
  const game = { id: `${away}-${home}`, date: DATE, startsAt: `${DATE}T23:00:00Z`, status, away: { team: club(away), score: null }, home: { team: club(home), score: null } };
  return { game, label: "", title: "", top: "", bottom: null, joiner: "@", header: "", detail: "7:00 PM", name: "", hasPlayers: true };
}

export const tiles = [tile("bos", "chi", "live"), tile("den", "lal", "scheduled")];
export const rows: BoardRow[] = seats.flatMap(([name, teamId, position, , hits]) => {
  const found = tiles.find(({ game }) => game.away.team.id === teamId || game.home.team.id === teamId);
  if (!found) return [];
  const line = (value: number) => (hits === undefined ? null : value);
  const pts = view("PTS", line(20.5), hits);
  return [{ ...pts, id: slug(name), name, position, headshotKey: null, teamAbbr: teamId.toUpperCase(), matchup: "", gameId: found.game.id, byStat: { PTS: pts, AST: view("AST", line(6.5), hits), REB: view("REB", line(8.5), hits), "3PM": view("3PM", line(2.5), hits), PRA: view("PRA", line(35.5), hits) } }];
});

function rostered(date: string, awayId: string, homeId: string): RosteredGame {
  const players = seats.filter(([name, teamId]) => (teamId === awayId || teamId === homeId) && name !== "Retired Brown").map(([name]) => slug(name));
  return { id: `${awayId}-${homeId}`, date, startsAt: `${date}T23:00:00Z`, awayId, homeId, players };
}

const players: SearchPlayer[] = seats.map(([name, teamId, position]) => ({ id: slug(name), name, teamId, position, headshotKey: null }));
const appearances = packAppearances(
  [rostered("2026-12-07", "gsw", "mil"), rostered(DATE, "bos", "chi"), rostered(DATE, "den", "lal"), rostered("2026-12-10", "lal", "bos"), rostered("2026-12-10", "sas", "okc"), rostered("2026-12-11", "nyk", "phi"), rostered("2026-12-12", "chi", "bos")],
  new Map(seats.map(([name, , , minutes]) => [slug(name), minutes])),
);
export const index = buildSlateIndex({ date: DATE, games: tiles, rows, teams, index: { players, appearances } });
export const context: SlateContext = { today: DATE, stat: "PTS", openGameId: null, recent: [] };
