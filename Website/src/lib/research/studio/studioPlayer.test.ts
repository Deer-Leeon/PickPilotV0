import { describe, expect, it } from "vitest";
import { getSlateDates, getSlatePlayers } from "@/data/repository";
import type { Grade, PlayerGameLogEntry, PlayerProp } from "@/data/types";
import {
  compareProps,
  compareRoster,
  filterRoster,
  lastTenBars,
  pickProp,
  resolvePlayer,
  resolveStudioPlayers,
  rosterHitRate,
  seasonMeans,
  studioRoster,
  zoneTint,
  type StudioRosterPlayer,
} from "./studioPlayer";

const game = (id: string, pts: number): PlayerGameLogEntry =>
  ({ id, date: "2026-11-01", opponentAbbr: "BOS", pts, reb: 2, ast: 3, threes: 1, min: 30 }) as PlayerGameLogEntry;

function row(id: string, name: string, grade: Grade | null, hits: number, sample: number): StudioRosterPlayer {
  return { id, name, position: "PG", teamAbbr: "NYK", headshotKey: null, gameId: "nyk-bos", grade, hits, sample };
}

describe("studio player research", () => {
  it("averages the log and leaves an empty log out", () => {
    expect(seasonMeans([])).toBeNull();
    expect(seasonMeans([game("a", 10), game("b", 20)])).toMatchObject({ pts: 15, reb: 2, ast: 3, min: 30 });
  });

  it("marks a bar a hit only when the game is over the line", () => {
    const bars = lastTenBars([game("a", 10), game("b", 14.5), game("c", 20)], "PTS", 14.5);
    expect(bars.map((bar) => bar.hit)).toEqual([false, false, true]);
  });

  it("sorts the rail by hit rate, then grade, and leaves a missing sample last", () => {
    const roster = [
      row("b", "B Player", "B", 9, 10),
      row("low", "Low A", "A", 5, 10),
      row("high", "High A", "A", 8, 10),
      row("none", "No Grade", null, 10, 10),
      row("empty", "Empty Sample", "A", 0, 0),
    ];
    expect([...roster].sort(compareRoster).map((player) => player.id)).toEqual(["b", "high", "low", "empty", "none"]);
  });

  it("gives a roster row's hit rate only when it has a sample", () => {
    expect(rosterHitRate(row("a", "A", "A", 3, 4))).toBe(0.75);
    expect(rosterHitRate(row("b", "B", "A", 0, 0))).toBeNull();
    expect(rosterHitRate({ ...row("c", "C", null, 0, 0), hits: null, sample: null })).toBeNull();
  });

  it("tints a soft defense or a strong zone emerald, and a tough rank amber", () => {
    const field = [30, 50, 70];
    expect(zoneTint(30, 24, field)).toBe("good");
    expect(zoneTint(50, 4, field)).toBe("good");
    expect(zoneTint(30, 4, field)).toBe("tough");
    expect(zoneTint(30, 15, field)).toBe("plain");
  });

  it("sorts a player's props by grade, then hit rate", () => {
    expect(compareProps("A", 0.5, "A-", 0.9)).toBeLessThan(0);
    expect(compareProps("A", 0.8, "A", 0.5)).toBeLessThan(0);
  });

  it("charts the requested market when it is posted, otherwise the best one, and nothing when none is posted", () => {
    const ordered = [{ stat: "RA" }, { stat: "PTS" }] as PlayerProp[];
    expect(pickProp(ordered, "PTS")?.stat).toBe("PTS");
    expect(pickProp(ordered, "REB")?.stat).toBe("RA");
    expect(pickProp(ordered, null)?.stat).toBe("RA");
    expect(pickProp([], "PTS")).toBeNull();
  });

  it("opens the best stored edge when no player is requested", () => {
    const roster = [row("low", "Low A", "A", 5, 10), row("high", "High A", "A", 8, 10)];
    expect(resolvePlayer(roster, null)).toBe("high");
    expect(resolvePlayer(roster, "low")).toBe("low");
  });

  it("keeps a requested player who is in the filtered list", () => {
    const roster = [
      { id: "a", gameId: "nyk-bos" },
      { id: "b", gameId: "lal-mem" },
    ] as StudioRosterPlayer[];
    expect(resolvePlayer(filterRoster(roster, "lal-mem"), "a")).toBe("b");
    expect(resolvePlayer(filterRoster(roster, null), "a")).toBe("a");
  });

  it("lists every rostered player for the date's games and nobody from another night", async () => {
    const slate = await getSlatePlayers("nba");
    const date = slate[0]!.game.date;
    const night = slate.filter((entry) => entry.game.date === date);
    const roster = studioRoster(slate, date);
    const expected = night.reduce(
      (sum, { rosters }) => sum + [rosters.away, rosters.home].reduce((count, side) => count + side.starters.length + side.bench.length, 0),
      0,
    );
    expect(roster).toHaveLength(expected);
    expect(roster.every((player) => night.some((entry) => entry.game.id === player.gameId))).toBe(true);
    expect(studioRoster(slate, "1999-01-01")).toEqual([]);
  });

  it("reads the Players URL: an unknown date or game falls back, and an off-slate player gives the best edge", async () => {
    const [dates, slate] = await Promise.all([getSlateDates("nba"), getSlatePlayers("nba")]);
    const tonight = resolveStudioPlayers(dates, slate, {});
    expect(tonight.selectedDate).toBe(dates.find((entry) => entry.isToday)?.date ?? dates[0]!.date);
    expect(tonight.gameId).toBeNull();
    expect(tonight.playerId).toBe(resolvePlayer(tonight.roster, null));

    const other = dates.find((entry) => entry.date !== tonight.selectedDate);
    if (other) expect(resolveStudioPlayers(dates, slate, { date: other.date }).selectedDate).toBe(other.date);
    expect(resolveStudioPlayers(dates, slate, { date: "1999-01-01", game: "nope" })).toMatchObject({ selectedDate: tonight.selectedDate, gameId: null });

    const game = tonight.night[1]!.game;
    const filtered = resolveStudioPlayers(dates, slate, { game: game.id, player: "nobody" });
    expect(filtered.gameId).toBe(game.id);
    expect(filtered.roster.find((player) => player.id === filtered.playerId)?.gameId).toBe(game.id);
  });

  it("carries the featured prop's grade and hits, and leaves them out when there is no prop", async () => {
    const slate = await getSlatePlayers("nba");
    const { game, rosters } = slate[0]!;
    const entry = rosters.away.starters[0]!;
    const player = studioRoster(slate, game.date).find((item) => item.id === entry.player.id)!;
    expect(player).toMatchObject({ teamAbbr: rosters.away.team.abbr, gameId: game.id });
    expect(player.grade).toBe(entry.featuredProp?.grade ?? null);
    expect(player.hits).toBe(entry.featuredHits?.hits ?? null);
    expect(player.sample).toBe(entry.featuredHits?.total ?? null);
  });
});
