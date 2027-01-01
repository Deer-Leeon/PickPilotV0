import { describe, expect, it } from "vitest";
import type { Game, InjuryReportEntry, Team } from "./types";
import { shareGameTeams, sharePlayerNight, shareSeasonCards } from "./shareSeasonCards";
import type { SeasonBoardCard } from "./repository";

const team = (id: string): Team => ({
  id,
  leagueId: "nba",
  abbr: id.toUpperCase(),
  city: id,
  nickname: id,
  fullName: id,
  color: "#000000",
  logoKey: id,
  venue: null,
});

const game = (id: string, away: Team, home: Team, date = "2026-12-22"): Game => ({
  id,
  leagueId: "nba",
  date,
  startsAt: `${date}T00:00:00.000Z`,
  status: "scheduled",
  network: "",
  venue: { name: home.city, city: home.city },
  away: { team: away, record: { wins: 0, losses: 0 } },
  home: { team: home, record: { wins: 0, losses: 0 } },
  markets: null,
});

const injury = (teamId: string, name: string): InjuryReportEntry => ({
  id: `${teamId}-${name}`,
  teamId,
  playerId: name,
  playerName: name,
  position: "G",
  status: "OUT",
  injury: "Rest",
  impactNote: null,
  headshotKey: null,
  minutes: null,
  points: null,
  averagesSeason: null,
  withoutHim: null,
});

describe("shareSeasonCards", () => {
  it("reuses one team and one injury list for every game of that club", () => {
    const bos = team("bos");
    const nyk = team("nyk");
    const bosOut = [injury("bos", "Tatum")];
    const nykOut = [injury("nyk", "Brunson")];
    const cards: SeasonBoardCard[] = [
      { game: game("bos-nyk", { ...bos }, { ...nyk }), awayInjuries: [...bosOut], homeInjuries: [...nykOut] },
      { game: game("nyk-bos", { ...nyk }, { ...bos }, "2026-12-25"), awayInjuries: [...nykOut], homeInjuries: [...bosOut] },
    ];
    const shared = shareSeasonCards(cards);
    expect(shared[0]!.game.away.team).toBe(shared[1]!.game.home.team);
    expect(shared[0]!.game.home.team).toBe(shared[1]!.game.away.team);
    expect(shared[0]!.awayInjuries).toBe(shared[1]!.homeInjuries);
    expect(shared[0]!.homeInjuries).toBe(shared[1]!.awayInjuries);
    expect(shared[0]!.awayInjuries).toEqual(bosOut);
    expect(shared[0]!.game.openMarkets).toBeUndefined();
  });

  it("keeps an empty injury list as one shared empty list", () => {
    const bos = team("bos");
    const nyk = team("nyk");
    const shared = shareSeasonCards([
      { game: { ...game("bos-nyk", bos, nyk), status: "final" }, awayInjuries: [], homeInjuries: [] },
      { game: { ...game("nyk-bos", nyk, bos), status: "final" }, awayInjuries: [], homeInjuries: [] },
    ]);
    expect(shared[0]!.awayInjuries).toBe(shared[1]!.homeInjuries);
    expect(shared[0]!.awayInjuries).toEqual([]);
  });
});

describe("sharePlayerNight", () => {
  it("points teammates at the same game and the same roster", () => {
    const bos = team("bos");
    const nyk = team("nyk");
    const slate = game("bos-nyk", bos, nyk);
    const person = (id: string): import("./types").Player => ({
      id,
      leagueId: "nba",
      teamId: "bos",
      name: id,
      position: "G",
      matchupPosition: "PG",
      positionGroup: "guards",
      role: "starter",
      depthOrder: 0,
      headshotKey: null,
    });
    const row = (id: string) => ({
      player: person(id),
      averages: { l3: null, l5: null, season: null } as never,
      samples: {} as never,
      featuredProp: null,
      featuredHits: null,
    });
    const roster = {
      gameId: slate.id,
      lineupStatus: "projected" as const,
      away: { team: { ...bos }, starters: [row("a")], bench: [], injuries: [] },
      home: { team: { ...nyk }, starters: [row("b")], bench: [], injuries: [] },
    };
    const research = (id: string) =>
      ({
        player: person(id),
        team: { ...bos },
        opponent: { ...nyk },
        game: { ...slate, away: { ...slate.away, team: { ...bos } } },
        isHome: false,
        props: [],
        gameLog: [{ id: `${id}-g`, date: "2026-12-20", opponentAbbr: "NYK", opponentLogoKey: null, isHome: false, restDays: 1, min: 30, pts: 10, reb: 2, ast: 3, threes: 1, fgm: 4, fga: 8, fg3m: 1, fg3a: 3, ftm: 1, fta: 1, pf: 1, usg: 20, oppRanks: { dvp: 4, pnr: null, defRtg: null, pace: null, iso: null, transition: null, ftRate: null, rebAllowed: null, zoneAtb3: null, zoneRim: null, paintPts: null, pullUp: null, catchShoot: null, corner3: null }, teammatesOut: [] }],
        priorLog: [],
        olderLog: [],
        missedLog: [],
        upcoming: {} as never,
        shotProfile: {} as never,
        similar: [],
        teammateOut: null,
        rosters: {
          ...roster,
          away: { ...roster.away, team: { ...bos }, starters: [row(id)] },
          home: { ...roster.home, team: { ...nyk } },
        },
      }) as import("./types").PlayerResearch;
    const shared = sharePlayerNight({
      games: [{ ...slate }],
      matchups: [{ rosters: roster, comparison: null, spotlightPlayer: person("a") }],
      research: [research("a"), research("b")],
    });
    expect(shared.research[0]!.game).toBe(shared.research[1]!.game);
    expect(shared.research[0]!.game).toBe(shared.games[0]);
    expect(shared.research[0]!.rosters).toBe(shared.research[1]!.rosters);
    expect(shared.research[0]!.rosters).toBe(shared.matchups[0]!.rosters);
    expect(shared.research[0]!.player).toBe(shared.matchups[0]!.spotlightPlayer);
    expect(shared.research[0]!.team).toBe(shared.research[1]!.team);
    expect(shared.research[0]!.gameLog[0]!.oppRanks).toEqual({ dvp: 4 });
    expect(shared.research[0]!.gameLog[0]!.pts).toBe(10);
  });
});

describe("shareGameTeams", () => {
  it("points every game at the same club object", () => {
    const bos = team("bos");
    const nyk = team("nyk");
    const shared = shareGameTeams([game("bos-nyk", { ...bos }, { ...nyk }), game("nyk-bos", { ...nyk }, { ...bos })]);
    expect(shared[0]!.away.team).toBe(shared[1]!.home.team);
    expect(shared[0]!.home.team).toBe(shared[1]!.away.team);
  });
});
