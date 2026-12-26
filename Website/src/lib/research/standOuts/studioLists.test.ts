import { beforeAll, describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import { SAMPLE_BRUNSON, SAMPLE_GAME, SAMPLE_LEADERS, SAMPLE_MATCHUP, SAMPLE_NIGHT, SAMPLE_TATUM } from "@/lib/research/knownGame";
import { resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { LEADER_WINDOWS } from "@/lib/research/leaders";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { PROP_WINDOWS } from "@/lib/research/propWindows";
import type { CollegePlayerLogGame, CollegeRosterPlayer } from "@/lib/research/studio/collegePlayers";
import type { MockupTop25Club } from "@/lib/research/studio/mockupTop25";
import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { STUDIO_LEADERS_DEFAULTS, filterStudioLeaders, rankStudioLeaders } from "@/lib/research/studio/studioLeaders";
import type { MockupRestClub } from "@/lib/research/studio/teamRest";
import { studioLinks } from "@/lib/routes";
import { clubNights, type ScheduleNight } from "@/lib/research/team/teamLog";
import { collegeMatchupStandOuts } from "./collegeMatchup";
import { collegePlayerStandOuts } from "./collegePlayers";
import { collegeSlateStandOuts } from "./collegeSlate";
import { collegeTeamStandOuts } from "./collegeTeam";
import { leaderStandOuts } from "./leaders";
import { STUDIO_PLAYER_SHOWS, playerMarketStandOuts } from "./playerMarket";
import { slateStandOuts } from "./slate";
import { FIGURE_MAX_LENGTH, MIN_STAND_OUT_SAMPLE, pickStandOuts, type StandOut } from "./standOut";
import { studioMatchupViews } from "./studio/matchup";
import { teamStandOuts } from "./team";

/** Every list Studio's side panel can show, built from the fixtures as its slots build them. */
const lists: { page: string; items: StandOut[] }[] = [];

beforeAll(() => {
  const links = studioLinks("nba");
  const date = SAMPLE_GAME.date;
  const rows = SAMPLE_LEADERS.filter((row) => row.kind === "player" && row.price !== 0);
  const games = [SAMPLE_GAME];
  const matchups = [SAMPLE_MATCHUP];
  const researchFor = (playerId: string | null) => (playerId === SAMPLE_TATUM.player.id ? SAMPLE_TATUM : playerId === SAMPLE_BRUNSON.player.id ? SAMPLE_BRUNSON : null);

  lists.push({ page: `games ${date}`, items: slateStandOuts(SAMPLE_NIGHT, links) });
  for (const board of SAMPLE_NIGHT) {
    const view = studioMatchupViews({ ...board, links });
    for (const window of MATCHUP_SAMPLES) {
      for (const stat of EDGE_STATS) lists.push({ page: `matchup ${board.game.id} ${window} ${stat}`, items: view(window, stat) });
    }
  }

  for (const game of games) {
    const { playerId } = resolveBroadcastPlayer({ game: game.id }, games, matchups);
    const research = researchFor(playerId);
    for (const { stat } of research?.props ?? []) {
      for (const window of PROP_WINDOWS) {
        lists.push({ page: `players ${playerId} ${stat} ${window}`, items: playerMarketStandOuts({ research: research!, stat, window }, STUDIO_PLAYER_SHOWS) });
      }
    }
  }

  const board = filterStudioLeaders(rows, { date, gameId: null, market: STUDIO_LEADERS_DEFAULTS.market, gradeA: false });
  for (const window of LEADER_WINDOWS) {
    lists.push({ page: `leaders ${date} ${window}`, items: leaderStandOuts(rankStudioLeaders(board, window), window, links) });
  }

  const teamNights = clubNights("bos", teamFinals([120, 118, 115, 112, 111, 130]), []);
  lists.push({ page: "team season win", items: teamStandOuts(teamNights, "season", "win", null, null) });
  lists.push({ page: "team h2h win", items: teamStandOuts(teamNights, "h2h", "win", "nyk", "NYK") });

  const fears: CollegeRosterPlayer = { id: "cbb-4711255", name: "Jeremy Fears Jr.", position: "G", teamId: "cbb-127", headshotKey: null };
  const fearsLog: CollegePlayerLogGame[] = [10, 10, 10, 10, 10, 20, 20, 20, 20, 20].map((pts, index) => ({
    id: `g${index}`,
    date: `2026-11-${String(index + 2).padStart(2, "0")}`,
    opponentAbbr: "OU",
    isHome: true,
    min: 30,
    pts,
    reb: 4,
    ast: 5,
    fg3m: 1,
    fgm: 4,
    fga: 9,
    starter: true,
  }));
  lists.push({ page: "college players fears", items: collegePlayerStandOuts(fears, fearsLog) });

  const collegeLinks = studioLinks("cbb");
  const oakland = collegeClub("cbb-2473", "Oakland", "OAK");
  const michigan = collegeClub("cbb-127", "Michigan State", "MSU");
  const collegeGame: Game = {
    id: "cbb-2473-cbb-127",
    leagueId: "cbb",
    date: "2026-12-22",
    startsAt: "2026-12-22T23:00:00Z",
    status: "scheduled",
    network: "",
    venue: { name: "Arena", city: "Town" },
    away: { team: oakland, record: { wins: 8, losses: 3 } },
    home: { team: michigan, record: { wins: 9, losses: 2 }, rank: 5 },
    markets: null,
  };
  lists.push({ page: "college games 2026-12-22", items: collegeSlateStandOuts([collegeGame], collegeLinks) });
  lists.push({
    page: "college matchup cbb-2473-cbb-127",
    items: collegeMatchupStandOuts({
      game: collegeGame,
      rest: { away: collegeRest(oakland, 5), home: collegeRest(michigan, 2) },
      top25: { away: collegeTop25(oakland, 0, 3), home: collegeTop25(michigan, 5, 1) },
    }),
  });
  lists.push({
    page: "college team michigan",
    items: pickStandOuts([
      teamStandOuts(clubNights("bos", teamFinals([120, 118, 115, 112, 111, 130]), []), "season", "win", null, null),
      collegeTeamStandOuts({ rank: 5, top25: collegeTop25(michigan, 5, 1) }),
    ]),
  });
});

function collegeClub(id: string, nickname: string, abbr: string): Team {
  return { id, leagueId: "cbb", abbr, city: nickname, nickname, fullName: nickname, color: "#000000", logoKey: null, venue: { name: "Arena", city: "Town" } };
}

function collegeRest(team: Team, restDays: number): MockupRestClub {
  return { team, restDays, recent: 1, window: [] };
}

function collegeTop25(team: Team, wins: number, losses: number): MockupTop25Club {
  return {
    team,
    tiles: { top25: { wins, losses }, unranked: null, overall: null, bestWin: null },
    games: [],
  };
}

function teamFinals(scores: readonly number[]): ScheduleNight[] {
  return scores.map((score, index) => ({
    id: `g${index}`,
    date: `2026-12-${String(index + 1).padStart(2, "0")}`,
    startsAt: `2026-12-${String(index + 1).padStart(2, "0")}T00:00:00Z`,
    status: "final",
    awayId: "bos",
    homeId: "nyk",
    awayScore: score,
    homeScore: 100,
    spreadAway: -4.5,
    spreadHome: 4.5,
    total: 210,
    moneylineAway: -150,
    moneylineHome: 130,
  }));
}

const RECORD = /(\d+) of (\d+)( games?)?/g;
const SAMPLE = /^( games?)? (last \d+|this season|last season|head to head)/;

describe("Studio's Stand Outs", () => {
  it("has something to say on every page", () => {
    expect(lists.some(({ page, items }) => page.startsWith("games") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("matchup") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("players") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("leaders") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("team") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("college players") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("college games") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("college matchup") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("college team") && items.length > 0)).toBe(true);
  });

  it("names the sample after every record, and never calls one out on a small sample", () => {
    for (const { page, items } of lists) {
      for (const item of items) {
        for (const match of item.text.matchAll(RECORD)) {
          const after = item.text.slice((match.index ?? 0) + `${match[1]} of ${match[2]}`.length);
          expect(SAMPLE.test(after), `${page}: ${item.text}`).toBe(true);
          expect(Number(match[2]), `${page}: ${item.text}`).toBeGreaterThanOrEqual(MIN_STAND_OUT_SAMPLE);
        }
      }
    }
  });

  it("carries one short figure and points at a spot on the page", () => {
    for (const { page, items } of lists) {
      for (const item of items) {
        expect(item.figure === null || item.figure.length <= FIGURE_MAX_LENGTH, `${page}: ${item.figure}`).toBe(true);
        expect(item.targets.length, `${page}: ${item.id}`).toBeGreaterThan(0);
      }
    }
  });
});
