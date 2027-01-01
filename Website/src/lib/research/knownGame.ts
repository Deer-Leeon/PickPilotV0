/**
 * One known game for the maths tests. No page loads this file.
 * Screens read the saved vendor files through src/data/repository.ts.
 */
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import type {
  Game,
  GameLineOffer,
  GameLines,
  GameMatchup,
  GameRosters,
  LeaderRow,
  MatchupSample,
  OppRanks,
  Player,
  PlayerGameLogEntry,
  PlayerProp,
  PlayerResearch,
  PlayerShotProfile,
  Position,
  PositionGroup,
  RotationPlayer,
  SampleLine,
  ShotZoneSplit,
  SlateGamePlayers,
  StatAverages,
  Team,
} from "@/data/types";
import { NBA_TEAMS } from "@/data/fixtures/nba/teams";

const team = (abbr: string): Team => {
  const found = NBA_TEAMS.find((entry) => entry.abbr === abbr);
  if (!found) throw new Error(abbr);
  return found;
};

export const SAMPLE_NYK = team("NYK");
export const SAMPLE_BOS = team("BOS");

const RANKS: OppRanks = {
  dvp: 15,
  pnr: null,
  defRtg: null,
  pace: null,
  iso: null,
  transition: null,
  ftRate: null,
  rebAllowed: null,
  zoneAtb3: null,
  zoneRim: null,
  paintPts: null,
  pullUp: null,
  catchShoot: null,
  corner3: null,
};

export const SAMPLE_GAME: Game = {
  id: "nyk-bos",
  leagueId: "nba",
  date: "2026-11-13",
  startsAt: "2026-11-14T00:30:00.000Z",
  status: "scheduled",
  network: "",
  venue: SAMPLE_BOS.venue ?? { name: "TD Garden", city: "Boston, MA" },
  away: { team: SAMPLE_NYK, record: { wins: 8, losses: 3 }, score: null },
  home: { team: SAMPLE_BOS, record: { wins: 9, losses: 3 }, score: null },
  markets: {
    spread: {
      away: { line: 4.5, price: -108, book: "FD", isBest: true },
      home: { line: -4.5, price: -112, book: "FD", isBest: false },
    },
    moneyline: {
      away: { line: null, price: 164, book: "FD", isBest: false },
      home: { line: null, price: -198, book: "FD", isBest: false },
    },
    total: {
      over: { line: 224.5, price: -110, book: "FD", isBest: false },
      under: { line: 224.5, price: -110, book: "FD", isBest: true },
    },
  },
};

function person(id: string, name: string, club: Team, position: Position, matchup: Player["matchupPosition"], group: PositionGroup, depth: number): Player {
  return { id, leagueId: "nba", teamId: club.id, name, position, matchupPosition: matchup, positionGroup: group, role: "starter", depthOrder: depth, headshotKey: null };
}

const BLANK: SampleLine = { averages: null, games: 0 };
const SAMPLES = Object.fromEntries(MATCHUP_SAMPLES.map((key) => [key, BLANK])) as Record<MatchupSample, SampleLine>;
const LINE: StatAverages = { pts: 20, reb: 5, ast: 5 };

function prop(playerId: string, stat: PlayerProp["stat"], line: number, grade: PlayerProp["grade"], featured: boolean): PlayerProp {
  return { playerId, gameId: SAMPLE_GAME.id, stat, line, over: { price: -110, book: "FD" }, under: { price: -110, book: "FD" }, grade, isFeatured: featured };
}

function row(player: Player, featured: PlayerProp | null, hits: { hits: number; total: number } | null = null): RotationPlayer {
  return { player, averages: { l3: LINE, l5: LINE, season: LINE }, samples: { ...SAMPLES }, featuredProp: featured, featuredHits: hits };
}

const brunson = person("jalen-brunson", "Jalen Brunson", SAMPLE_NYK, "PG", "PG", "guards", 0);
const hart = person("josh-hart", "Josh Hart", SAMPLE_NYK, "SG", "SG", "guards", 1);
const tatum = person("jayson-tatum", "Jayson Tatum", SAMPLE_BOS, "SF", "SF", "wings", 2);
const white = person("derrick-white", "Derrick White", SAMPLE_BOS, "SG", "SG", "guards", 3);

export const SAMPLE_INJURY = {
  id: "inj-hart",
  teamId: SAMPLE_NYK.id,
  playerId: hart.id,
  playerName: "Josh Hart",
  position: "SG" as const,
  status: "OUT" as const,
  injury: "Knee",
  impactNote: null,
  headshotKey: null,
  minutes: null,
  points: null,
  averagesSeason: null,
  withoutHim: null,
};

export const SAMPLE_ROSTERS: GameRosters = {
  gameId: SAMPLE_GAME.id,
  lineupStatus: "confirmed",
  away: {
    team: SAMPLE_NYK,
    starters: [row(brunson, prop(brunson.id, "PTS", 26.5, "B", true), { hits: 8, total: 12 }), row(hart, prop(hart.id, "REB", 6.5, "B", true), { hits: 7, total: 12 })],
    bench: [],
    injuries: [SAMPLE_INJURY],
  },
  home: {
    team: SAMPLE_BOS,
    starters: [row(tatum, prop(tatum.id, "PTS", 28.5, "A", true), { hits: 8, total: 12 }), row(white, null)],
    bench: [],
    injuries: [],
  },
};

export const SAMPLE_PLAYERS: RotationPlayer[] = [...SAMPLE_ROSTERS.away.starters, ...SAMPLE_ROSTERS.home.starters];

function offer(market: GameLineOffer["market"], side: GameLineOffer["side"], title: string, wins: number, losses: number): GameLineOffer {
  return { id: `${SAMPLE_GAME.id}:${market}:${side}`, gameId: SAMPLE_GAME.id, market, side, title, slipTitle: title, price: -110, book: "FD", trend: { wins, losses, label: "ATS" }, isBest: false };
}

export const SAMPLE_LINES: GameLines = {
  gameId: SAMPLE_GAME.id,
  consensusTotal: 224.5,
  spread: [offer("spread", "away", "NYK +4.5", 8, 3), offer("spread", "home", "BOS -4.5", 6, 6)],
  total: [offer("total", "over", "Over 224.5", 6, 6), offer("total", "under", "Under 224.5", 6, 6)],
  moneyline: [offer("moneyline", "away", "NYK Knicks", 6, 6), offer("moneyline", "home", "BOS Celtics", 6, 6)],
  derivatives: [offer("h1_spread", "away", "NYK 1H +2.5", 6, 6)],
};

export const SAMPLE_SLATE: SlateGamePlayers[] = [{ game: SAMPLE_GAME, rosters: SAMPLE_ROSTERS }];
export const SAMPLE_NIGHT = [{ game: SAMPLE_GAME, rosters: SAMPLE_ROSTERS, lines: SAMPLE_LINES }];
export const SAMPLE_MATCHUP: GameMatchup = { rosters: SAMPLE_ROSTERS, comparison: null, spotlightPlayer: tatum };

const DATES = Array.from({ length: 12 }, (_, index) => {
  const day = 22 + index;
  return day <= 31 ? `2026-10-${String(day).padStart(2, "0")}` : `2026-11-${String(day - 31).padStart(2, "0")}`;
});
const POINTS = [30, 30, 30, 30, 30, 30, 30, 30, 20, 20, 20, 20];
const ASSISTS = [6, 6, 6, 6, 6, 6, 6, 8, 8, 8, 8, 2];

function gameLog(playerId: string): PlayerGameLogEntry[] {
  return DATES.map((date, index) => ({
    id: `${playerId}-${date}`,
    date,
    opponentAbbr: "MIA",
    opponentLogoKey: null,
    isHome: index % 2 === 0,
    restDays: 1,
    min: 34,
    pts: POINTS[index] ?? 0,
    reb: 8,
    ast: ASSISTS[index] ?? 0,
    threes: 2,
    fgm: 8,
    fga: 18,
    fg3m: 2,
    fg3a: 7,
    ftm: 4,
    fta: 5,
    pf: 2,
    usg: null,
    oppRanks: RANKS,
    teammatesOut: [],
  }));
}

function profile(zones: ShotZoneSplit[]): PlayerShotProfile {
  const empty = { l5: [], season: [] };
  return { zones: { l5: [], season: zones }, shotTypes: empty, playTypes: empty };
}

function research(player: Player, club: Team, opponent: Team, isHome: boolean, zones: ShotZoneSplit[]): PlayerResearch {
  return {
    player,
    team: club,
    opponent,
    game: SAMPLE_GAME,
    isHome,
    props: [prop(player.id, "PTS", player.id === tatum.id ? 28.5 : 26.5, "B", true), prop(player.id, "AST", 5.5, "B", false)],
    gameLog: gameLog(player.id),
    priorLog: [],
    olderLog: [],
    missedLog: [],
    upcoming: { gameId: SAMPLE_GAME.id, date: SAMPLE_GAME.date, opponentAbbr: opponent.abbr, isHome, restDays: 2, projectedMin: null, projectedFga: null, oppRanks: RANKS, teammatesOut: [] },
    shotProfile: profile(zones),
    similar: [{ playerId: "paolo-banchero", date: "2026-11-01", playerName: "Paolo Banchero", teamAbbr: "ORL", headshotKey: null, line: 24.5, actual: 28 }],
    teammateOut: player.id === tatum.id ? { ...SAMPLE_INJURY, teamId: club.id } : null,
    rosters: SAMPLE_ROSTERS,
  };
}

export const SAMPLE_TATUM = research(tatum, SAMPLE_BOS, SAMPLE_NYK, true, []);
export const SAMPLE_BRUNSON = research(brunson, SAMPLE_NYK, SAMPLE_BOS, false, [{ zone: "atb3", share: 40, fgPct: 38, oppRank: 25 }]);

const RUN = [true, true, true, true, true];
const RUN_TEN = [true, false, true, false, true, ...RUN];

function leader(partial: Pick<LeaderRow, "id" | "kind" | "category" | "name" | "team" | "propLabel" | "target">): LeaderRow {
  return {
    ...partial,
    headshotKey: null,
    matchupLabel: "@ BOS",
    slipShort: "OVER",
    position: partial.kind === "player" ? "SF" : null,
    line: 28.5,
    averages: partial.kind === "player" ? { season: 26, l5: 22, l10: 24 } : null,
    slipTitle: partial.propLabel,
    slipSubtitle: "8/12 this season",
    gameId: SAMPLE_GAME.id,
    date: SAMPLE_GAME.date,
    hits: 8,
    sample: 12,
    lastFive: RUN,
    lastTen: RUN_TEN,
    price: -110,
    book: "FD",
    grade: "B",
  };
}

export const SAMPLE_LEADERS: LeaderRow[] = [
  leader({ id: "prop:jayson-tatum:PTS:over:28.5", kind: "player", category: "PTS", name: "Jayson Tatum", team: SAMPLE_BOS, propLabel: "Over 28.5 PTS", target: { kind: "player", playerId: tatum.id, stat: "PTS" } }),
  leader({ id: `${SAMPLE_GAME.id}:spread:away`, kind: "team", category: "TEAM", name: "New York Knicks", team: SAMPLE_NYK, propLabel: "NYK +4.5 Spread", target: { kind: "game", gameId: SAMPLE_GAME.id } }),
];
