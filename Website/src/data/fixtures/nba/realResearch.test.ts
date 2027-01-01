import { describe, expect, it } from "vitest";
import type { Game } from "../../types";
import { indexGoat } from "./realMatchup";
import { buildRealLeaders, buildRealMatchups, buildRealResearch } from "./realResearch";
import type { SavedPlayerGame } from "./realGoat";
import type { SavedProp } from "./realGoatFeeds";
import { NBA_TEAMS } from "./teams";

const bos = NBA_TEAMS.find((team) => team.abbr === "BOS")!;
const atl = NBA_TEAMS.find((team) => team.abbr === "ATL")!;

const GAME: Game = {
  id: "bos-atl",
  leagueId: "nba",
  date: "2026-12-08",
  startsAt: "2026-12-08T00:00:00.000Z",
  status: "final",
  network: "",
  venue: { name: "State Farm Arena", city: "Atlanta, GA" },
  away: { team: bos, record: { wins: 10, losses: 8 }, score: 111 },
  home: { team: atl, record: { wins: 8, losses: 10 }, score: 97 },
  markets: null,
};

function log(date: string, pts: number): SavedPlayerGame {
  return {
    season: 2026,
    date,
    away: "BOS",
    home: "ATL",
    team: "BOS",
    playerId: 7,
    name: "Jayson Tatum",
    position: "F",
    min: 34,
    pts,
    reb: 8,
    ast: 5,
    fgm: 8,
    fga: 18,
    fg3m: 2,
    fg3a: 7,
    ftm: 4,
    fta: 5,
    tov: 2,
    pf: 2,
  };
}

const DATES = ["2026-10-22", "2026-10-24", "2026-10-26", "2026-10-28", "2026-10-30", "2026-11-01", "2026-11-03", "2026-11-05", "2026-12-08"];

describe("real research", () => {
  const logs = DATES.map((date, index) => log(date, 20 + index));
  const index = indexGoat(
    [
      {
        date: "2026-12-08",
        away: "BOS",
        home: "ATL",
        source: "actual",
        lineupStatus: "confirmed",
        awayPlayers: [{ playerId: 7, name: "Jayson Tatum", position: "F", starter: true }],
        homePlayers: [],
      },
    ],
    logs,
    { savedAt: "2026-12-10T00:00:00.000Z", entries: [] },
  );
  const props: SavedProp[] = [{ vendorGameId: 1, date: "2026-12-08", away: "BOS", home: "ATL", playerId: 7, stat: "PTS", line: 26.5, over: -110, under: -110 }];
  const input = { index, logs, props, zones: [], averages: [], advanced: [], tracking: [], schedule: [], playTypes: [] };

  it("ranks a night by hit rate and leaves the grade blank", () => {
    const rows = buildRealLeaders([GAME], input);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Jayson Tatum", grade: null, headshotKey: "1628369", line: 26.5, book: "FD" });
    expect(rows[0]?.sample).toBeGreaterThan(0);
    expect(rows[0]?.hits).toBeLessThanOrEqual(rows[0]?.sample ?? 0);
  });

  it("gives the chart, the roster and Leaders the same saved book", () => {
    const other = { ...input, props: [{ ...props[0]!, book: "DK" as const }] };
    const both = { over: { price: -110, book: "DK" }, under: { price: -110, book: "DK" } };
    expect(buildRealLeaders([GAME], other)[0]?.book).toBe("DK");
    expect(buildRealResearch(GAME, "jayson-tatum", other)?.props[0]).toMatchObject(both);
    const open = indexGoat([], logs, { savedAt: "2026-12-10T00:00:00.000Z", entries: [] });
    expect(buildRealMatchups([GAME], { ...other, index: open })[0]?.rosters.away.bench[0]?.featuredProp).toMatchObject(both);
  });

  it("ranks a player from the props when no lineup was posted", () => {
    const open = indexGoat([], logs, { savedAt: "2026-12-10T00:00:00.000Z", entries: [] });
    const rows = buildRealLeaders([{ ...GAME, status: "scheduled", away: { ...GAME.away, score: null }, home: { ...GAME.home, score: null } }], { ...input, index: open });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.name).toBe("Jayson Tatum");
    expect(rows[0]?.grade).toBeNull();
    const matchups = buildRealMatchups([{ ...GAME, status: "scheduled", away: { ...GAME.away, score: null }, home: { ...GAME.home, score: null } }], { ...input, index: open });
    expect(matchups[0]?.rosters.away.bench.map((entry) => entry.player.name)).toEqual(["Jayson Tatum"]);
    expect(buildRealResearch(GAME, "jayson-tatum", { ...input, index: open })?.props[0]?.line).toBe(26.5);
  });

  it("keeps a game he did not play off the sample", () => {
    const absent = { ...log("2026-11-22", 0), min: 0, pts: 0 };
    const withMiss = indexGoat(
      [
        {
          date: "2026-12-08",
          away: "BOS",
          home: "ATL",
          source: "actual" as const,
          lineupStatus: "confirmed" as const,
          awayPlayers: [{ playerId: 7, name: "Jayson Tatum", position: "F", starter: true }],
          homePlayers: [],
        },
      ],
      [...logs, absent],
      { savedAt: "2026-12-10T00:00:00.000Z", entries: [] },
    );
    const research = buildRealResearch(GAME, "jayson-tatum", { ...input, index: withMiss, logs: [...logs, absent] });
    expect(research?.gameLog).toHaveLength(DATES.length);
    expect(research?.missedLog).toEqual([{ id: "2026-11-22-atl", date: "2026-11-22", opponentAbbr: "ATL", opponentLogoKey: null, isHome: false }]);
  });

  it("counts a boxed team game that left him off the sheet as a miss", () => {
    const teammate = { ...log("2026-11-08", 10), playerId: 8, name: "Derrick White" };
    const rows = [...logs, teammate];
    const withGap = indexGoat(
      [
        {
          date: "2026-12-08",
          away: "BOS",
          home: "ATL",
          source: "actual" as const,
          lineupStatus: "confirmed" as const,
          awayPlayers: [{ playerId: 7, name: "Jayson Tatum", position: "F", starter: true }],
          homePlayers: [],
        },
      ],
      rows,
      { savedAt: "2026-12-10T00:00:00.000Z", entries: [] },
    );
    const research = buildRealResearch(GAME, "jayson-tatum", { ...input, index: withGap, logs: rows });
    expect(research?.gameLog).toHaveLength(DATES.length);
    expect(research?.missedLog).toEqual([{ id: "2026-11-08-atl", date: "2026-11-08", opponentAbbr: "ATL", opponentLogoKey: null, isHome: false }]);
  });

  it("keeps a game he played when a zero-minute line was saved for the same night", () => {
    const ghost = { ...log("2026-10-22", 0), min: 0 };
    const rows = [ghost, ...logs];
    const doubled = indexGoat(
      [
        {
          date: "2026-12-08",
          away: "BOS",
          home: "ATL",
          source: "actual" as const,
          lineupStatus: "confirmed" as const,
          awayPlayers: [{ playerId: 7, name: "Jayson Tatum", position: "F", starter: true }],
          homePlayers: [],
        },
      ],
      rows,
      { savedAt: "2026-12-10T00:00:00.000Z", entries: [] },
    );
    const research = buildRealResearch(GAME, "jayson-tatum", { ...input, index: doubled, logs: rows });
    expect(research?.gameLog.some((game) => game.date === "2026-10-22" && game.pts > 0)).toBe(true);
    expect(research?.gameLog.find((game) => game.date === "2026-10-22")?.teammatesOut).toEqual([]);
    expect(research?.missedLog.some((game) => game.date === "2026-10-22")).toBe(false);
  });

  it("records a teammate who was on the sheet and did not play", () => {
    const sat = { ...log("2026-10-24", 0), playerId: 8, name: "Derrick White", min: 0, pts: 0, reb: 0, ast: 0 };
    const rows = [...logs, sat];
    const indexed = indexGoat(
      [
        {
          date: "2026-12-08",
          away: "BOS",
          home: "ATL",
          source: "actual" as const,
          lineupStatus: "confirmed" as const,
          awayPlayers: [{ playerId: 7, name: "Jayson Tatum", position: "F", starter: true }],
          homePlayers: [],
        },
      ],
      rows,
      { savedAt: "2026-12-10T00:00:00.000Z", entries: [] },
    );
    const research = buildRealResearch(GAME, "jayson-tatum", { ...input, index: indexed, logs: rows });
    expect(research?.gameLog.find((game) => game.date === "2026-10-24")?.teammatesOut).toEqual(["derrick-white"]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-24")?.teammatesWith).toEqual([]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-22")?.teammatesOut).toEqual([]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-22")?.teammatesWith).toEqual([]);
  });

  it("counts a teammate missing from the box score as out, and leaves games outside his tenure off both sides", () => {
    const white = (date: string, min: number): SavedPlayerGame => ({ ...log(date, 12), playerId: 8, name: "Derrick White", min });
    const rows = [...logs, white("2026-10-24", 28), white("2026-10-28", 30)];
    const indexed = indexGoat(
      [
        {
          date: "2026-12-08",
          away: "BOS",
          home: "ATL",
          source: "actual" as const,
          lineupStatus: "confirmed" as const,
          awayPlayers: [{ playerId: 7, name: "Jayson Tatum", position: "F", starter: true }],
          homePlayers: [],
        },
      ],
      rows,
      { savedAt: "2026-12-10T00:00:00.000Z", entries: [] },
    );
    const research = buildRealResearch(GAME, "jayson-tatum", { ...input, index: indexed, logs: rows });
    expect(research?.gameLog.find((game) => game.date === "2026-10-22")?.teammatesOut).toEqual([]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-22")?.teammatesWith).toEqual([]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-24")?.teammatesWith).toEqual(["derrick-white"]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-26")?.teammatesOut).toEqual(["derrick-white"]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-26")?.teammatesWith).toEqual([]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-30")?.teammatesOut).toEqual([]);
    expect(research?.gameLog.find((game) => game.date === "2026-10-30")?.teammatesWith).toEqual([]);
  });

  it("charts the saved log, uses the checked headshot, and leaves minutes and grades blank", () => {
    const research = buildRealResearch(GAME, "jayson-tatum", input);
    expect(research?.player.name).toBe("Jayson Tatum");
    expect(research?.player.headshotKey).toBe("1628369");
    expect(research?.props[0]?.grade).toBeNull();
    expect(research?.upcoming.projectedMin).toBeNull();
    expect(research?.gameLog).toHaveLength(DATES.length);
    expect(research?.gameLog.every((game) => game.oppRanks.dvp === null)).toBe(true);
    expect(research?.gameLog.at(-1)?.threes).toBe(2);
    expect(research?.shotProfile.playTypes.season).toEqual([]);
  });

  it("ranks paint defense from the restricted area and the rest of the paint", () => {
    const research = buildRealResearch(GAME, "jayson-tatum", {
      ...input,
      zones: [{ season: 2026, date: "2026-12-08", team: "BOS", playerId: 7, zone: "paint", fgm: 4, fga: 8 }],
      averages: [
        {
          season: 2026,
          category: "shooting",
          type: "by_zone_opponent",
          team: "ATL",
          stats: { restricted_area_opp_fgm: 10, restricted_area_opp_fga: 20, "in_the_paint_(non-ra)_opp_fgm": 5, "in_the_paint_(non-ra)_opp_fga": 10 },
        },
        {
          season: 2026,
          category: "shooting",
          type: "by_zone_opponent",
          team: "BOS",
          stats: { restricted_area_opp_fgm: 8, restricted_area_opp_fga: 10, "in_the_paint_(non-ra)_opp_fgm": 4, "in_the_paint_(non-ra)_opp_fga": 5 },
        },
      ],
    });
    expect(research?.shotProfile.zones.season.find((zone) => zone.zone === "paint")?.oppRank).toBe(1);
  });
});
