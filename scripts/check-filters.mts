/**
 * Checks the Players filters against the raw saved rows. Read-only.
 *
 * Every filter is worked out again here from the box scores, tracking, zones,
 * schedule and play types, with none of the site's own calculations, then
 * compared with the games the site keeps. It covers every filter and every pair
 * of filters, for 20 players and all 7 mixes of seasons, and lists how many
 * games have a figure for each filter.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/check-filters.mts
 *   … check-filters.mts --player luka-doncic --filters "s:2024,2025,2026,away,defRtg:21~30"   one sample, game by game
 *
 * `PICKPILOT_DATA` picks another save, as for the updater.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { nbaDir } from "../Website/src/data/dataPaths.ts";
import { buildRealGames } from "../Website/src/data/fixtures/nba/realSchedule.ts";
import { loadRealResearch, loadRealResearchInput } from "../Website/src/data/fixtures/nba/realResearchLoad.ts";
import { NBA_TEAMS } from "../Website/src/data/fixtures/nba/teams.ts";
import { ensureSavedNbaFromFiles } from "../Website/src/data/savedNba.ts";
import { applyLogFilters, parseLogFilters, type LogFilterChoice } from "../Website/src/lib/research/logFilters.ts";

interface Box { season: number; date: string; away: string; home: string; team: string; playerId: number; name: string; position: string; min: number | null; pts: number; reb: number; ast: number; fgm?: number; fga?: number; fg3m?: number; fg3a?: number; fta: number; pf: number }
interface Night { season?: number; date: string; away: string; home: string; awayScore: number | null; homeScore: number | null; postseason?: boolean }
interface Advanced { season: number; date: string; team: string; playerId: number; pace: number | null; usage: number | null; defRating?: number | null }
interface Tracking { season: number; date: string; team: string; playerId: number; drives: number | null; timeOfPoss: number | null; pullFgm: number | null; pullFga: number | null }
interface Zone { season: number; date: string; team: string; zone: string; fgm: number; fga: number }
interface Play { season: number; team: string; playType: string; poss: number; points: number }

const raw = <T,>(file: string): T[] => JSON.parse(readFileSync(resolve(nbaDir(), file), "utf8")) as T[];
const box = raw<Box>("real-player-games.json");
const schedule = raw<Night>("real-schedule.json");
const advanced = raw<Advanced>("real-advanced.json");
const tracking = raw<Tracking>("real-tracking.json");
const zones = raw<Zone>("real-shot-zones.json");
const plays = raw<Play>("real-play-type-defense.json");

const SEASONS = [2024, 2025, 2026];
const WINDOWS = { all: 0, l5: 5, l10: 10, l15: 15 } as const;
type Window = keyof typeof WINDOWS;
const sat = (row: Box) => row.min === null || row.min <= 0;
const rival = (row: { team: string; away: string; home: string }) => (row.team === row.home ? row.away : row.home);

/** season|date|team → that night's schedule row. */
const nightOf = new Map<string, Night>();
for (const row of schedule) for (const team of [row.away, row.home]) nightOf.set(`${row.season ?? 2026}|${row.date}|${team}`, row);
const facing = (season: number, date: string, team: string) => {
  const night = nightOf.get(`${season}|${date}|${team}`);
  return night ? (night.home === team ? night.away : night.home) : null;
};

/** What each defense allowed on each night: metric → season → team → [date, value]. */
type Allowed = Map<string, [string, number][]>;
const sums = new Map<string, { top: number; bottom: number }>();
const add = (metric: string, season: number, team: string, date: string, top: number, bottom: number) => {
  const key = `${metric}|${season}|${team}|${date}`;
  const sum = sums.get(key) ?? { top: 0, bottom: 0 };
  sums.set(key, { top: sum.top + top, bottom: sum.bottom + bottom });
};
const groupOf = (position: string) => (/^(PG|SG|G)$|^G[-/]/i.test(position.trim()) ? "guards" : /^C/i.test(position.trim()) ? "bigs" : "wings");
const minutes = new Map(box.map((row) => [`${row.date}|${row.team}|${row.playerId}`, row.min]));
const clubsIn = new Map<string, Set<string>>();
for (const row of box) {
  if (sat(row)) continue;
  const game = `${row.season}|${row.date}|${row.away}|${row.home}`;
  clubsIn.set(game, (clubsIn.get(game) ?? new Set()).add(row.team));
}
for (const row of box) {
  if (sat(row)) continue;
  if (row.fg3a != null) add("fg3aAllow", row.season, rival(row), row.date, row.fg3a, 0);
  if (row.fta != null) add("ftaAllow", row.season, rival(row), row.date, row.fta, 0);
  if (clubsIn.get(`${row.season}|${row.date}|${row.away}|${row.home}`)!.size === 2) for (const group of ["guards", "wings", "bigs"]) add(`dvp-${group}`, row.season, rival(row), row.date, groupOf(row.position) === group ? row.pts : 0, 0);
}
const paces = new Map<string, number[]>();
for (const row of advanced) {
  const min = minutes.get(`${row.date}|${row.team}|${row.playerId}`);
  if (row.defRating != null && min != null && min > 0) add("defRtg", row.season, row.team, row.date, row.defRating * min, min);
  if (row.pace != null && row.pace >= 80 && row.pace <= 130) {
    const key = `${row.season}|${row.team}|${row.date}`;
    paces.set(key, [...(paces.get(key) ?? []), row.pace]);
  }
}
for (const row of tracking) {
  const defense = facing(row.season, row.date, row.team);
  if (defense && row.pullFga && row.pullFgm != null) add("pullUp", row.season, defense, row.date, row.pullFgm * 100, row.pullFga);
}
for (const row of zones) {
  const defense = facing(row.season, row.date, row.team);
  if (defense && row.fga > 0 && ["atb3", "mid", "paint", "ra"].includes(row.zone)) add(row.zone, row.season, defense, row.date, row.fgm * 100, row.fga);
}
const allowed = new Map<string, Allowed>();
const store = (metric: string, season: string, team: string, date: string, value: number) => {
  const key = `${metric}|${season}`;
  const teams = allowed.get(key) ?? new Map();
  teams.set(team, [...(teams.get(team) ?? []), [date, value]]);
  allowed.set(key, teams);
};
for (const [key, { top, bottom }] of sums) {
  const [metric, season, team, date] = key.split("|") as [string, string, string, string];
  store(metric, season, team, date, bottom > 0 ? top / bottom : top);
}
for (const [key, values] of paces) {
  const [season, team, date] = key.split("|") as [string, string, string];
  const order = values.sort((a, b) => a - b);
  store("pace", season, team, date, (order[(order.length - 1) >> 1]! + order[order.length >> 1]!) / 2);
}

const rankCache = new Map<string, number | null>();
/** The defense's place entering that night: 1 plus every club that had allowed less on average. */
function entering(metric: string, season: number, date: string, team: string, window: Window): number | null {
  const key = `${metric}|${season}|${date}|${team}|${window}`;
  const hit = rankCache.get(key);
  if (hit !== undefined) return hit;
  const size = WINDOWS[window];
  const means = new Map<string, number>();
  for (const [club, nights] of allowed.get(`${metric}|${season}`) ?? []) {
    const before = nights.filter(([day]) => day < date).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, value]) => value);
    const used = size ? before.slice(-size) : before;
    if (used.length >= (size || 5)) means.set(club, used.reduce((sum, value) => sum + value, 0) / used.length);
  }
  const mine = means.get(team);
  const rank = mine === undefined || means.size < 15 ? null : 1 + [...means.values()].filter((value) => mine - value > 1e-9).length;
  rankCache.set(key, rank);
  return rank;
}

function playRank(type: string, season: number, team: string): number | null {
  const league = plays.filter((row) => row.season === season && row.playType === type && row.poss >= 30);
  const mine = league.find((row) => row.team === team);
  return mine && league.length === 30 ? 1 + league.filter((row) => row.points / row.poss < mine.points / mine.poss).length : null;
}

const usage = new Map(advanced.map((row) => [`${row.season}|${row.date}|${row.playerId}`, row.usage]));
const tracked = new Map(tracking.map((row) => [`${row.season}|${row.date}|${row.playerId}`, row]));
const clubDates = new Map<string, string[]>();
for (const row of schedule) for (const team of [row.away, row.home]) clubDates.set(`${row.season ?? 2026}|${team}`, [...(clubDates.get(`${row.season ?? 2026}|${team}`) ?? []), row.date]);

const PLAY_TYPES = ["pnrHandler", "iso", "transition", "spotUp", "handoff", "postUp", "putback", "offScreen"];
const ENTERING = ["dvp", "defRtg", "pullUp", "pace", "fg3aAllow", "ftaAllow", "atb3", "mid", "paint", "ra"];
const STATS = ["min", "pts", "ast", "reb", "usg", "fg", "fga", "fg3a", "fg3m", "fta", "pf", "drives", "poss", "margin", "total"];
const SPLITS = ["home", "away", "regular", "playoffs", "b2b", "blowout", "noblowout"];

/** The raw figure behind a range, or null. */
function figure(row: Box, id: string, group: string, window: Window): number | null {
  const against = rival(row);
  if (PLAY_TYPES.includes(id)) return playRank(id, row.season, against);
  if (ENTERING.includes(id)) return entering(id === "dvp" ? `dvp-${group}` : id, row.season, row.date, against, window);
  const key = `${row.season}|${row.date}|${row.playerId}`;
  if (id === "usg") return (usage.get(key) ?? 0) > 0 ? usage.get(key)! : null;
  if (id === "drives") return tracked.get(key)?.drives ?? null;
  if (id === "poss") return tracked.get(key)?.timeOfPoss ?? null;
  if (id === "fg") return row.fga ? ((row.fgm ?? 0) / row.fga) * 100 : null;
  if (id === "margin" || id === "total") {
    const night = nightOf.get(`${row.season}|${row.date}|${row.team}`);
    if (night?.homeScore == null || night.awayScore == null) return null;
    return id === "total" ? night.homeScore + night.awayScore : (night.homeScore - night.awayScore) * (row.team === row.home ? 1 : -1);
  }
  return (row as unknown as Record<string, number | null | undefined>)[id] ?? (["fga", "fg3a", "fg3m"].includes(id) ? 0 : null);
}

const roster = new Map<string, { first: string; last: string; played: Set<string> }>();
for (const row of box) {
  const key = `${row.season}|${row.team}|${row.playerId}`;
  const span = roster.get(key) ?? { first: row.date, last: row.date, played: new Set<string>() };
  if (row.date < span.first) span.first = row.date;
  if (row.date > span.last) span.last = row.date;
  if (!sat(row)) span.played.add(row.date);
  roster.set(key, span);
}

function matches(row: Box, token: string, group: string, window: Window, idOf: ReadonlyMap<string, number>): boolean {
  const range = /^(\w+):(-?[\d.]+)?~(-?[\d.]+)?$/.exec(token);
  if (range) {
    if (!range[2] && !range[3]) return true;
    const value = figure(row, range[1]!, group, window);
    return value !== null && (!range[2] || value >= Number(range[2])) && (!range[3] || value <= Number(range[3]));
  }
  const [kind, name] = token.split(":") as [string, string | undefined];
  if (kind === "opp") return rival(row) === name;
  if (kind === "with" || kind === "out") {
    const span = roster.get(`${row.season}|${row.team}|${idOf.get(name!)}`);
    if (!span || row.date < span.first || row.date > span.last) return false;
    return span.played.has(row.date) === (kind === "with");
  }
  const night = nightOf.get(`${row.season}|${row.date}|${row.team}`);
  if (kind === "home" || kind === "away") return (row.team === row.home) === (kind === "home");
  if (kind === "regular" || kind === "playoffs") return night?.postseason === (kind === "playoffs");
  if (kind === "b2b") return (clubDates.get(`${row.season}|${row.team}`) ?? []).includes(new Date(Date.parse(row.date) - 86_400_000).toISOString().slice(0, 10));
  const margin = figure(row, "margin", group, window);
  return margin !== null && (kind === "blowout" ? Math.abs(margin) >= 20 : Math.abs(margin) < 20);
}

ensureSavedNbaFromFiles();
const input = loadRealResearchInput();
const idOf = new Map([...input.index.slugs].map(([id, slug]) => [slug, id]));
const arg = (name: string) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : undefined;
};

/** The site's own logs for a player, opened on the last game he played. */
function siteLogs(id: number) {
  const mine = box.filter((row) => row.playerId === id && !sat(row)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const last = mine.findLast((row) => row.season === 2026);
  const slug = input.index.slugs.get(id);
  if (!last || !slug) return null;
  const game = buildRealGames(input.schedule.filter((row) => row.date === last.date && row.home === last.home), NBA_TEAMS)[0];
  const research = game ? loadRealResearch(game, slug) : null;
  return research ? { research, mine, slug, last } : null;
}

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((value, index) => value === b[index]);
const expected = (mine: readonly Box[], choice: LogFilterChoice, group: string) => {
  const kept = mine.filter((row) => choice.scope.includes(row.season as 2026) && choice.chips.every((chip) => matches(row, chip, group, choice.rankWindow ?? "all", idOf)));
  return choice.count === "all" ? kept : kept.slice(-choice.count);
};
const nameOf = (row: Box) => `${row.date}-${rival(row).toLowerCase()}`;

const only = arg("player");
if (only) {
  const found = siteLogs(idOf.get(only) ?? -1);
  if (!found) throw new Error(`No saved games for ${only}`);
  const choice: LogFilterChoice = { ...parseLogFilters(arg("filters") ?? ""), count: "all" };
  const rows = expected(found.mine, choice, groupOf(found.research.player.position));
  const site = applyLogFilters(found.research.gameLog, found.research.priorLog, [], choice, found.research.olderLog).games;
  for (const row of rows) console.log(nameOf(row), `${row.pts} pts`, `${row.min} min`, choice.chips.filter((chip) => chip.includes("~")).map((chip) => `${chip.split(":")[0]} ${figure(row, chip.split(":")[0]!, groupOf(found.research.player.position), choice.rankWindow ?? "all")}`).join(", "));
  console.log(`${rows.length} games by hand, ${site.length} on the site, ${same(rows.map(nameOf), site.map((game) => game.id)) ? "same games" : "DIFFERENT"}`);
  process.exit(0);
}

const counts = new Map<number, number>();
const seasonsPlayed = new Map<number, Set<number>>();
for (const row of box) {
  if (sat(row)) continue;
  counts.set(row.playerId, (counts.get(row.playerId) ?? 0) + 1);
  seasonsPlayed.set(row.playerId, (seasonsPlayed.get(row.playerId) ?? new Set()).add(row.season));
}
const veterans = [...counts].filter(([id]) => seasonsPlayed.get(id)!.size === 3).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([id]) => id);
// Luka and Tatum, then players spread from the most games to the fewest, so short logs are tested too.
const spread = Array.from({ length: 60 }, (_, index) => veterans[Math.floor((index * veterans.length) / 60)]!);
const players = [...new Set([idOf.get("luka-doncic"), idOf.get("jayson-tatum"), ...spread.filter((_, index) => index % 3 === 0), ...spread])].filter((id): id is number => id !== undefined);
const scopes = Array.from({ length: 7 }, (_, index) => SEASONS.filter((__, bit) => (index + 1) & (1 << bit)));

let compared = 0;
let differences = 0;
let checked = 0;
const coverage = new Map<string, [number, number]>();
for (const id of players) {
  if (checked === 20) break;
  const found = siteLogs(id);
  if (!found) continue;
  checked += 1;
  const { research, mine, last } = found;
  const group = groupOf(research.player.position);
  const median = (key: string) => {
    const values = mine.flatMap((row) => figure(row, key, group, "all") ?? []).sort((a, b) => a - b);
    return values[values.length >> 1];
  };
  const mate = [...roster].filter(([key]) => key.startsWith(`2026|${last.team}|`) && !key.endsWith(`|${id}`)).sort((a, b) => b[1].played.size - a[1].played.size).map(([key]) => input.index.slugs.get(Number(key.split("|")[2])))[2];
  const tokens = [
    ...SPLITS,
    `opp:${research.opponent.abbr}`,
    ...(mate ? [`out:${mate}`, `with:${mate}`] : []),
    ...[...ENTERING, ...PLAY_TYPES].flatMap((key, index) => [index % 2 ? `${key}:1~10` : `${key}:21~30`, `${key}:~`]),
    ...STATS.flatMap((key) => (median(key) === undefined ? [] : [`${key}:${median(key)}~`, `${key}:~${median(key)}`])),
  ];
  for (const key of [...ENTERING, ...PLAY_TYPES, ...STATS]) {
    for (const season of SEASONS) {
      const rows = mine.filter((row) => row.season === season);
      const [have, total] = coverage.get(`${key}|${season}`) ?? [0, 0];
      coverage.set(`${key}|${season}`, [have + rows.filter((row) => figure(row, key, group, "all") !== null).length, total + rows.length]);
    }
  }
  const answers = new Map<string, Map<string, Set<Box>>>();
  for (const window of ["all", "l5", "l10", "l15"] as const) answers.set(window, new Map(tokens.map((token) => [token, new Set(mine.filter((row) => matches(row, token, group, window, idOf)))])));
  const compare = (chips: string[], scope: readonly number[], rankWindow: Window, count: number | "all") => {
    const choice = { scope, chips, count, rankWindow } as LogFilterChoice;
    const kept = mine.filter((row) => scope.includes(row.season) && chips.every((chip) => answers.get(rankWindow)!.get(chip)!.has(row))).map(nameOf);
    const want = count === "all" ? kept : kept.slice(-count);
    const got = applyLogFilters(research.gameLog, research.priorLog, [], choice, research.olderLog).games.map((game) => game.id);
    compared += 1;
    if (same(want, got)) return;
    differences += 1;
    if (differences <= 20) console.log(`DIFFERENT ${found.slug} ${scope.join("+")} ${rankWindow} ${chips.join(" & ")}: ${want.length} by hand, ${got.length} on the site. First: ${want.find((name) => !got.includes(name)) ?? got.find((name) => !want.includes(name))}`);
  };
  const clash = (a: string, b: string) => ["home,away", "regular,playoffs", "blowout,noblowout"].includes(`${a},${b}`) || (a.startsWith("out:") && b.startsWith("with:"));
  for (const scope of scopes) {
    tokens.forEach((first, index) => {
      for (const window of ["all", "l5", "l10", "l15"] as const) compare([first], scope, window, "all");
      for (const second of tokens.slice(index + 1)) if (!clash(first, second) && first.split(":")[0] !== second.split(":")[0]) compare([first, second], scope, "all", index % 2 ? 10 : "all");
    });
  }
}
console.log("\nGames with a figure, by season (24/25, 25/26, 26/27):");
for (const key of [...ENTERING, ...PLAY_TYPES, ...STATS]) console.log(key.padEnd(11), SEASONS.map((season) => coverage.get(`${key}|${season}`)!).map(([have, total]) => `${have}/${total}`.padEnd(11)).join(" "));
console.log(`\n${checked} players, ${compared.toLocaleString("en-US")} samples compared, ${differences} differences.`);
if (differences > 0 || checked < 20) process.exitCode = 1;
