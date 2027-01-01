import { describe, expect, it } from "vitest";
import { filterTeammates } from "@/lib/research/teammates";
import { packBoardRows } from "@/lib/research/broadcast/boardRowPack";
import { columnRoster } from "@/lib/research/broadcast/columnRoster";
import { isMarked } from "@/lib/research/injuryMark";
import { nightMatchup } from "@/lib/research/broadcast/playerFile";
import { playerNightView, readNightRows } from "@/lib/research/broadcast/playerNightView";
import type { Game } from "../../types";
import type { SavedInjury, SavedPlayerGame } from "./realGoat";
import type { SavedProp } from "./realGoatFeeds";
import { buildRealMatchupSource, indexGoat } from "./realMatchup";
import { buildRealMatchups, buildRealResearch } from "./realResearch";
import type { SavedRosterPlayer } from "./realRosters";
import { loadRealMatchups, loadRealResearchInput, savedPlayerNightDates } from "./realResearchLoad";
import { loadRealGames } from "./realSchedule";
import { rosterIds } from "./realRoster";
import { searchPlayers } from "./searchPlayers";
import { NBA_TEAMS } from "./teams";

const bos = NBA_TEAMS.find((team) => team.abbr === "BOS")!;
const atl = NBA_TEAMS.find((team) => team.abbr === "ATL")!;
const GAME: Game = {
  id: "bos-atl",
  leagueId: "nba",
  date: "2026-12-08",
  startsAt: "2026-12-09T00:00:00.000Z",
  status: "scheduled",
  network: "",
  venue: { name: "State Farm Arena", city: "Atlanta, GA" },
  away: { team: bos, record: { wins: 10, losses: 8 }, score: null },
  home: { team: atl, record: { wins: 8, losses: 10 }, score: null },
  markets: null,
};

const log = (playerId: number, name: string, min: number, more: Partial<SavedPlayerGame> = {}): SavedPlayerGame => ({
  season: 2026, date: "2026-12-01", away: "BOS", home: "ATL", team: "BOS", playerId, name, position: "G",
  min, pts: 12, reb: 4, ast: 3, fgm: 5, fga: 10, fg3m: 1, fg3a: 3, ftm: 1, fta: 2, tov: 1, pf: 2, ...more,
});
const hurt = (playerId: number, name: string, more: Partial<SavedInjury> = {}): SavedInjury => ({
  playerId, name, team: "BOS", position: "G", status: "QUESTIONABLE", description: "Injury/Illness - Left Knee Soreness (2026-12-08, BOS@ATL).", ...more,
});

const logs = [
  log(1, "Starter One", 34),
  log(2, "Posted Two", 25),
  log(3, "Short Three", 10),
  log(4, "Long Four", 30, { season: 2025, date: "2026-03-01" }),
];
const props: SavedProp[] = [{ vendorGameId: 1, date: "2026-12-08", away: "BOS", home: "ATL", playerId: 2, stat: "PTS", line: 10.5, over: -110, under: -110 }];
const entries = [
  hurt(1, "Starter One"),
  hurt(2, "Posted Two"),
  hurt(3, "Short Three"),
  hurt(4, "Long Four", { status: "DOUBTFUL" }),
  hurt(5, "New Five", { team: "ATL" }),
  hurt(6, "Fine Six", { status: "PROBABLE" }),
  hurt(7, "Gone Seven", { status: "OUT" }),
  hurt(8, "Later Eight", { description: "Injury/Illness - Rest (2026-12-10, BOS@NYK)." }),
];
const lineup = { date: "2026-12-08", away: "BOS", home: "ATL", source: "projected", lineupStatus: "projected", awayPlayers: [{ playerId: 1, name: "Starter One", position: "G", starter: true }], homePlayers: [] } as const;

function input(lineups = true, posted = props, report = entries, played = logs, rosters: readonly SavedRosterPlayer[] = []) {
  return { index: indexGoat(lineups ? [{ ...lineup, awayPlayers: [...lineup.awayPlayers], homePlayers: [] }] : [], played, { savedAt: "2026-12-08T12:00:00Z", entries: report }, rosters), logs: played, props: posted, zones: [], averages: [], advanced: [], tracking: [], schedule: [], playTypes: [] };
}

const listed = (game: Game, data = input()) => {
  const { away, home } = buildRealMatchups([game], data)[0]!.rosters;
  return { away: [...away.starters, ...away.bench].map((entry) => entry.player.id), home: [...home.starters, ...home.bench].map((entry) => entry.player.id) };
};

describe("marked players on the roster", () => {
  it("adds missing ones after the others, most minutes first, on the club the report names", () => {
    expect(listed(GAME)).toEqual({ away: ["starter-one", "posted-two", "long-four", "short-three", "gone-seven"], home: ["new-five"] });
    expect([...rosterIds([GAME], input())[0]!].sort()).toEqual(["gone-seven", "long-four", "new-five", "posted-two", "short-three", "starter-one"]);
  });

  it("adds them to a game with props alone", () => {
    expect(listed(GAME, input(false)).away).toEqual(["posted-two", "starter-one", "long-four", "short-three", "gone-seven"]);
  });

  it("adds nobody to a game with no lineup or props, or one under way", () => {
    expect(listed(GAME, input(false, []))).toEqual({ away: [], home: [] });
    expect(rosterIds([GAME], input(false, []))).toEqual([[]]);
    expect(listed({ ...GAME, status: "live" })).toEqual({ away: ["starter-one", "posted-two", "short-three"], home: [] });
  });

  it("opens a player with no games this season, or none at all", () => {
    const back = buildRealResearch(GAME, "long-four", input());
    expect(back?.team.abbr).toBe("BOS");
    expect(back?.gameLog).toHaveLength(0);
    expect(back?.priorLog).toHaveLength(1);
    expect(back?.olderLog).toEqual([]);
    const fresh = buildRealResearch(GAME, "new-five", input());
    expect(fresh).toMatchObject({ isHome: true, gameLog: [], priorLog: [], props: [] });
    expect(buildRealResearch(GAME, "fine-six", input())).toBeNull();
  });

  it("reads marks onto rows packed without them", () => {
    const data = input();
    const matchups = buildRealMatchups([GAME], data);
    const research = rosterIds([GAME], data)[0]!.map((id) => buildRealResearch(GAME, id, data)!);
    const { rows } = playerNightView([GAME], matchups, research, null);
    const packed = packBoardRows(rows);
    expect(packed.some((row) => "injury" in row)).toBe(false);
    const read = readNightRows({ games: [GAME], matchups: matchups.map(nightMatchup), rows: packed });
    expect(read.find((row) => row.id === "long-four")?.injury).toMatchObject({ label: "Doubtful", reason: "Left Knee Soreness" });
    expect(read.every((row) => row.injury)).toBe(true);
    expect(readNightRows({ games: [{ ...GAME, status: "final" }], matchups: matchups.map(nightMatchup), rows: packed }).some((row) => row.injury)).toBe(false);
  });
});

describe("players who are out", () => {
  const out = (id: number, name: string, more: Partial<SavedInjury> = {}) => hurt(id, name, { status: "OUT", ...more });
  const played = [...logs, log(10, "Star Ten", 36), log(11, "Callup Eleven", 38), log(12, "Moved Twelve", 20)];
  const report = [
    out(11, "Callup Eleven", { description: "G League - Two-Way (2026-12-08, BOS@ATL)." }),
    out(7, "Gone Seven"),
    out(10, "Star Ten"),
    hurt(3, "Short Three"),
    out(12, "Moved Twelve", { team: "ATL" }),
  ];
  const data = input(true, props, report, played);

  it("follow players who may play, with the G League last", () => {
    expect(listed(GAME, data)).toEqual({ away: ["starter-one", "posted-two", "short-three", "star-ten", "gone-seven", "callup-eleven"], home: ["moved-twelve"] });
    expect(rosterIds([GAME], data)[0]).toContain("star-ten");
  });

  it("open on the club the report names, unless a prop lists them", () => {
    expect(buildRealResearch(GAME, "moved-twelve", data)?.team.abbr).toBe("ATL");
    const posted = input(true, [...props, { ...props[0]!, playerId: 12 }], report, played);
    expect(listed(GAME, posted).away).toContain("moved-twelve");
    expect(buildRealResearch(GAME, "moved-twelve", posted)?.team.abbr).toBe("BOS");
  });

  it("are not their own teammate out", () => {
    const research = buildRealResearch(GAME, "callup-eleven", data)!;
    expect(research.upcoming.teammatesOut).toEqual(["inj-7", "inj-10"]);
    expect(research.teammateOut?.id).toBe("inj-7");
  });

  it("join the teammate filter, except those in the G League", () => {
    const matchups = buildRealMatchups([GAME], data);
    const research = { ...buildRealResearch(GAME, "starter-one", data)!, rosters: matchups[0]!.rosters };
    expect(filterTeammates(research).map((mate) => mate.id)).toEqual(["posted-two", "short-three", "star-ten", "gone-seven"]);
    const lineupOnly = buildRealResearch(GAME, "starter-one", data)!;
    expect(filterTeammates(lineupOnly).map((mate) => mate.id)).toContain("gone-seven");
    expect(filterTeammates(lineupOnly).map((mate) => mate.id)).not.toContain("callup-eleven");
  });

  it("are packed as out for older builds, and read back from the report", () => {
    const matchups = buildRealMatchups([GAME], data);
    const { rows } = playerNightView([GAME], matchups, [], null);
    const packed = packBoardRows(rows);
    expect(packed.find((row) => row.id === "star-ten")?.out).toBe(true);
    expect(packed.find((row) => row.id === "starter-one")?.out).toBe(false);
    const read = readNightRows({ games: [GAME], matchups: matchups.map(nightMatchup), rows: packed.map((row) => ({ ...row, out: true })) });
    expect(read.some((row) => "out" in row)).toBe(false);
    expect(read.find((row) => row.id === "starter-one")?.injury).toBeUndefined();
    expect(read.find((row) => row.id === "star-ten")?.injury).toMatchObject({ tone: "bad", minutes: 36 });
  });

  it("are found on the report's club, and only when a night lists one known from the report alone", () => {
    const found = searchPlayers(data.index, (id) => rosterIds([GAME], data)[0]!.includes(id));
    expect(found.find((player) => player.id === "moved-twelve")?.teamId).toBe("atl");
    expect(found.some((player) => player.id === "gone-seven")).toBe(true);
    expect(searchPlayers(data.index, () => false).some((player) => player.id === "gone-seven")).toBe(false);
  });
});

describe("the rest of the club", () => {
  const roster: SavedRosterPlayer[] = [
    { playerId: 1, name: "Starter One", team: "BOS", position: "G" },
    { playerId: 9, name: "Bench Nine", team: "BOS", position: "F" },
    { playerId: 13, name: "Idle Thirteen", team: "ATL", position: "C" },
  ];
  const data = input(true, props, entries, logs, roster);

  it("lists an active-roster teammate on a scheduled game, even with no lineup seat, prop or mark", () => {
    expect(listed(GAME, data)).toEqual({
      away: ["starter-one", "posted-two", "long-four", "short-three", "gone-seven", "bench-nine"],
      home: ["new-five", "idle-thirteen"],
    });
    expect(rosterIds([GAME], data)[0]).toEqual(expect.arrayContaining(["bench-nine", "idle-thirteen"]));
  });

  it("does not import today's roster onto a live or final, and lists last-club appearances instead", () => {
    const live = { ...GAME, status: "live" as const };
    expect(listed(live, data).away).toEqual(["starter-one", "posted-two", "short-three"]);
    expect(listed(live, data).away).not.toContain("bench-nine");
    expect(listed({ ...GAME, status: "final" }, data).home).not.toContain("idle-thirteen");
  });

  it("leaves a traded player off a later game of his old club", () => {
    const moved = [...logs, log(3, "Short Three", 12, { date: "2026-12-06", away: "ATL", home: "NYK", team: "ATL" })];
    expect(listed({ ...GAME, status: "live" }, input(true, props, entries, moved, roster)).away).not.toContain("short-three");
    const laterMove = [...logs, log(3, "Short Three", 12, { date: "2026-12-10", away: "ATL", home: "NYK", team: "ATL" })];
    expect(listed({ ...GAME, status: "final" }, input(true, props, entries, laterMove, roster)).away).toContain("short-three");
  });

  it("opens a roster-only player with a research file, including one with no games", () => {
    const idle = buildRealResearch(GAME, "idle-thirteen", data);
    expect(idle).toMatchObject({ isHome: true, gameLog: [], priorLog: [], props: [] });
    expect(idle?.player.name).toBe("Idle Thirteen");
  });

  it("adds nobody extra when the roster file is missing", () => {
    expect(listed(GAME, input())).toEqual({ away: ["starter-one", "posted-two", "long-four", "short-three", "gone-seven"], home: ["new-five"] });
  });

  it("leaves Matchup on the lineup", () => {
    const source = buildRealMatchupSource(GAME, data.index);
    expect([...source.rosters.away.starters, ...source.rosters.away.bench].map((entry) => entry.player.id)).toEqual(["starter-one"]);
    expect([...source.rosters.home.starters, ...source.rosters.home.bench]).toEqual([]);
  });
});

describe("the saved report", () => {
  it("puts every marked player of a scheduled game in the column with his mark", () => {
    const { index } = loadRealResearchInput();
    const nights = savedPlayerNightDates();
    const games = loadRealGames().filter((game) => game.status === "scheduled" && nights.has(game.date));
    const matchups = loadRealMatchups(games);
    const { rows } = playerNightView(games, matchups, [], null);
    const read = readNightRows({ games, matchups: matchups.map(nightMatchup), rows: packBoardRows(rows) });
    let checked = 0;
    for (const game of games) {
      const groups = columnRoster(read, game, "PTS");
      if (groups.length === 0) continue;
      const listedRows = new Map(groups.flatMap((group) => [...group.shown, ...group.folded]).map((row) => [row.id, row]));
      for (const team of [game.away.team, game.home.team]) {
        for (const entry of index.injuries.get(team.abbr) ?? []) {
          if (!isMarked({ status: entry.status, injury: entry.description }, game)) continue;
          expect(listedRows.get(index.slugs.get(entry.playerId)!)?.injury?.status, `${entry.name} in ${game.id}`).toBe(entry.status);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
