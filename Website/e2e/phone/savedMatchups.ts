import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Matchup URLs chosen from the saved schedule, lineups and injuries, so a
 * phone check opens a game whose current state is the one it measures.
 */

const fixtureDir = resolve(__dirname, "../../src/data/fixtures/nba");
const SEASON = 2026;

interface ScheduleRow {
  date: string;
  startsAt: string;
  status: "final" | "live" | "scheduled" | "postponed";
  away: string;
  home: string;
  season?: number;
}

interface LineupPlayer {
  playerId: number;
  name: string;
  position: string;
  starter: boolean;
}

interface SavedLineup {
  date: string;
  away: string;
  home: string;
  source: "actual" | "projected";
  lineupStatus: "confirmed" | "projected";
  awayPlayers: LineupPlayer[];
  homePlayers: LineupPlayer[];
}

interface SavedInjury {
  playerId: number;
  name: string;
  team: string;
  status: "OUT" | "DOUBTFUL" | "QUESTIONABLE" | "PROBABLE";
}

interface InjuryFile {
  savedAt: string | null;
  entries: SavedInjury[];
}

const NICKNAME: Record<string, string> = {
  ATL: "Hawks",
  BOS: "Celtics",
  BKN: "Nets",
  CHA: "Hornets",
  CHI: "Bulls",
  CLE: "Cavaliers",
  DAL: "Mavericks",
  DEN: "Nuggets",
  DET: "Pistons",
  GSW: "Warriors",
  HOU: "Rockets",
  IND: "Pacers",
  LAC: "Clippers",
  LAL: "Lakers",
  MEM: "Grizzlies",
  MIA: "Heat",
  MIL: "Bucks",
  MIN: "Timberwolves",
  NOP: "Pelicans",
  NYK: "Knicks",
  OKC: "Thunder",
  ORL: "Magic",
  PHI: "76ers",
  PHX: "Suns",
  POR: "Trail Blazers",
  SAC: "Kings",
  SAS: "Spurs",
  TOR: "Raptors",
  UTA: "Jazz",
  WAS: "Wizards",
};

const SLOTS = ["PG", "SG", "SF", "PF", "C"] as const;

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(resolve(fixtureDir, name), "utf8")) as T;
}

function gameId(away: string, home: string): string {
  return `${away.toLowerCase()}-${home.toLowerCase()}`;
}

export function matchupPath(date: string, away: string, home: string, section?: string): string {
  const path = `/nba/studio/matchup?date=${date}&game=${gameId(away, home)}`;
  return section ? `${path}&section=${section}` : path;
}

function preferredSlots(position: string): number[] {
  const key = position.trim().toUpperCase();
  if (key === "G" || key === "GUARD") return [0, 1];
  if (key === "F" || key === "FORWARD") return [2, 3];
  if (key === "C" || key === "CENTER") return [4];
  return [];
}

/** Five slots in PG to C order, or null when five starters cannot be placed. */
function placeStarters(players: readonly LineupPlayer[]): LineupPlayer[] | null {
  const slots: (LineupPlayer | null)[] = [null, null, null, null, null];
  const rest: LineupPlayer[] = [];
  for (const player of players) {
    if (!player.starter) continue;
    const direct = SLOTS.indexOf(player.position.trim().toUpperCase() as (typeof SLOTS)[number]);
    if (direct >= 0 && !slots[direct]) slots[direct] = player;
    else rest.push(player);
  }
  for (const player of rest) {
    const open = preferredSlots(player.position).find((index) => !slots[index]);
    const fallback = open ?? slots.findIndex((slot) => !slot);
    if (fallback < 0) continue;
    slots[fallback] = player;
  }
  if (slots.some((slot) => !slot)) return null;
  return slots.filter((slot): slot is LineupPlayer => slot !== null);
}

function seasonGames(): ScheduleRow[] {
  return readJson<ScheduleRow[]>("real-schedule.json")
    .filter((row) => (row.season ?? SEASON) === SEASON)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.away.localeCompare(b.away));
}

function lineupsByGame(): Map<string, SavedLineup> {
  return new Map(readJson<SavedLineup[]>("real-lineups.json").map((row) => [`${row.date}|${row.away}|${row.home}`, row]));
}

function placedFive(lineup: SavedLineup | undefined): { away: LineupPlayer[]; home: LineupPlayer[] } | null {
  if (!lineup) return null;
  const away = placeStarters(lineup.awayPlayers);
  const home = placeStarters(lineup.homePlayers);
  return away && home ? { away, home } : null;
}

export interface SavedMatchup {
  date: string;
  away: string;
  home: string;
  path: string;
}

function asMatchup(game: ScheduleRow, section?: string): SavedMatchup {
  return { date: game.date, away: game.away, home: game.home, path: matchupPath(game.date, game.away, game.home, section) };
}

/** Dec 10 Chicago at Orlando: a final with confirmed fives, pinned so the clock does not move layout checks. */
export const PINNED_FINAL: SavedMatchup = {
  date: "2026-12-10",
  away: "CHI",
  home: "ORL",
  path: "/nba/studio/matchup?date=2026-12-10&game=chi-orl",
};

function easternToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** The night Matchup leaves out of the URL: today when it has games, otherwise the next night that does. */
function slateToday(): string {
  const dates = [...new Set(seasonGames().map((game) => game.date))].sort();
  const today = easternToday();
  if (dates.includes(today)) return today;
  return dates.find((date) => date > today) ?? dates[0] ?? "";
}

/** Matchup for a club's soonest unfinished game. Tonight and that night's first game stay out of the URL. */
export function upcomingMatchupPath(abbr: string): string {
  const games = seasonGames();
  const mine = games.filter((game) => game.away === abbr || game.home === abbr);
  const pick = mine.find((game) => game.status === "scheduled" || game.status === "live") ?? mine[mine.length - 1];
  if (!pick) throw new Error(`No saved game for ${abbr}.`);
  const first = games.find((game) => game.date === pick.date);
  if (!first) throw new Error(`No saved games on ${pick.date}.`);
  const id = gameId(pick.away, pick.home);
  const params = new URLSearchParams();
  if (id !== gameId(first.away, first.home)) params.set("game", id);
  if (pick.date !== slateToday()) params.set("date", pick.date);
  const query = params.toString();
  return query ? `/nba/studio/matchup?${query}` : "/nba/studio/matchup";
}

/** A scheduled game with no placed five. The court stays empty. Scoring share still draws from the club's boxes. */
export function unpostedMatchup(section?: string): SavedMatchup {
  const lineups = lineupsByGame();
  const game = seasonGames().find((row) => row.status === "scheduled" && !placedFive(lineups.get(`${row.date}|${row.away}|${row.home}`)));
  if (!game) throw new Error("No scheduled game without a placed five in the saved schedule.");
  return asMatchup(game, section);
}

/** A scheduled game whose saved five is still projected. */
export function projectedMatchup(section?: string): SavedMatchup {
  const lineups = lineupsByGame();
  const game = seasonGames().find((row) => {
    if (row.status !== "scheduled") return false;
    const lineup = lineups.get(`${row.date}|${row.away}|${row.home}`);
    return lineup?.lineupStatus === "projected" && placedFive(lineup) !== null;
  });
  if (!game) throw new Error("No scheduled game with a projected five. Pull projected lineups again.");
  return asMatchup(game, section);
}

export interface InjuryMatchup extends SavedMatchup {
  awayName: string;
  homeName: string;
  awayCount: number;
  homeCount: number;
}

/** A scheduled game whose saved report still has a folded side and a short side. */
export function injuriesMatchup(): InjuryMatchup {
  const report = readJson<InjuryFile>("real-injuries.json");
  if (!report.savedAt) throw new Error("The injury list has not been saved.");
  const counts = new Map<string, number>();
  for (const entry of report.entries) counts.set(entry.team, (counts.get(entry.team) ?? 0) + 1);
  const game = seasonGames().find((row) => {
    if (row.status !== "scheduled") return false;
    const away = counts.get(row.away) ?? 0;
    const home = counts.get(row.home) ?? 0;
    return (away > 3 && home > 0 && home <= 3) || (home > 3 && away > 0 && away <= 3);
  });
  if (!game) throw new Error("No scheduled game whose injury report still has the fold counts this check measures.");
  return {
    ...asMatchup(game, "injuries"),
    awayName: NICKNAME[game.away] ?? game.away,
    homeName: NICKNAME[game.home] ?? game.home,
    awayCount: counts.get(game.away) ?? 0,
    homeCount: counts.get(game.home) ?? 0,
  };
}

export interface QuestionableMatchup extends SavedMatchup {
  playerName: string;
  /** Starters the report does not list. They show Active. */
  activeCount: number;
  /** Status words for listed starters who are not the questionable one. */
  otherStatuses: string[];
}

const STATUS_WORD: Record<SavedInjury["status"], string> = {
  OUT: "Out",
  DOUBTFUL: "Doubtful",
  QUESTIONABLE: "Questionable",
  PROBABLE: "Probable",
};

/** A scheduled game with a posted five and exactly one questionable starter. */
export function questionableMatchup(): QuestionableMatchup {
  const lineups = lineupsByGame();
  const report = readJson<InjuryFile>("real-injuries.json");
  const byPlayer = new Map(report.entries.map((entry) => [entry.playerId, entry]));
  for (const game of seasonGames()) {
    if (game.status !== "scheduled") continue;
    const five = placedFive(lineups.get(`${game.date}|${game.away}|${game.home}`));
    if (!five) continue;
    const starters = [...five.away, ...five.home];
    const listed = starters.flatMap((player) => {
      const injury = byPlayer.get(player.playerId);
      return injury ? [{ player, injury }] : [];
    });
    const questionable = listed.filter((row) => row.injury.status === "QUESTIONABLE");
    if (questionable.length === 1) {
      return {
        ...asMatchup(game, "lineups"),
        playerName: questionable[0]!.player.name,
        activeCount: starters.length - listed.length,
        otherStatuses: listed.filter((row) => row.injury.status !== "QUESTIONABLE").map((row) => STATUS_WORD[row.injury.status]),
      };
    }
  }
  throw new Error("No scheduled game with a posted five and exactly one questionable starter.");
}
