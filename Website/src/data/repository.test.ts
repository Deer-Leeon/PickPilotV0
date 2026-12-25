import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import { CBB } from "./fixtures/cbb/league";
import { BOOKS, NBA } from "./fixtures/nba/league";
import { loadRealGames } from "./fixtures/nba/realSchedule";
import { readNbaPlayTapes } from "./studioFiles/build";
import {
  getClubRecords,
  getLeague,
  getLeagues,
  getLiveMatchup,
  getNbaGameTape,
  getNightLeaders,
  getPlayerNightView,
  getSearchIndex,
  getShellSeason,
  getSportsbooks,
} from "./repository";

describe("league", () => {
  it("lists the NBA and college basketball, and looks each up by id", async () => {
    const leagues = await getLeagues();
    expect(leagues).toEqual([NBA, CBB]);
    expect(await getLeague("nba")).toEqual(NBA);
    expect(await getLeague("cbb")).toEqual(CBB);
    expect(await getLeague("nfl")).toBeNull();
  });

  it("keeps the NBA Players night files off college", async () => {
    expect(await getPlayerNightView("cbb", "", null)).toEqual({ games: [], matchups: [], rows: [], version: "saved", research: [] });
  });

  it("opens college Studio on the saved seed: nights, Duke, and a search list", async () => {
    const season = await getShellSeason("cbb");
    expect(season.nights.length).toBeGreaterThan(0);
    expect(season.teams.some((team) => team.id === "cbb-150" && team.fullName === "Duke Blue Devils")).toBe(true);
    expect((await getClubRecords("cbb")).length).toBeGreaterThan(0);
    const search = await getSearchIndex("cbb");
    expect(search.players.length).toBeGreaterThan(0);
    expect(season.teams.some((team) => team.id === "cbb-127" && team.fullName === "Michigan State Spartans")).toBe(true);
    expect(search.players.some((player) => player.id === "cbb-4711255" && player.name === "Jeremy Fears Jr." && player.teamId === "cbb-127" && player.headshotKey === null)).toBe(
      true,
    );
    expect(search.trends).toEqual([]);
    expect((await getShellSeason("nba")).nights.length).toBeGreaterThan(0);
  });

  it("names every book once, with a readable tile", async () => {
    const books = await getSportsbooks("nba");
    expect(books.map((book) => book.id).sort()).toEqual([...BOOKS].sort());
    for (const book of books) expect(contrastRatio(book.color, book.onColor), book.id).toBeGreaterThanOrEqual(4.5);
    expect(await getSportsbooks("cbb")).toEqual(books);
    expect(await getSportsbooks("nfl")).toEqual([]);
  });

  it("reads one NBA tape without the caller loading the league file", async () => {
    const tape = await getNbaGameTape("2026-12-23", "sas-bkn");
    expect(tape?.gameId).toBe("sas-bkn");
    expect(tape?.date).toBe("2026-12-23");
    expect(tape?.away).toBe("SAS");
    expect(tape?.home).toBe("BKN");
    expect(tape?.plays.length).toBeGreaterThan(0);
    expect(await getNbaGameTape("2026-12-25", "mia-bos")).toBeNull();
    expect(await getNbaGameTape("2026-12-25", "sas-nyk")).toBeNull();
    expect(await getNbaGameTape("2026-10-20", "bos-det")).toBeNull();
    const saved = new Set(readNbaPlayTapes().filter((row) => row.plays.length > 0).map((row) => `${row.date}|${row.away}|${row.home}`));
    const live = loadRealGames().find((game) => game.status === "live" && !saved.has(`${game.date}|${game.away.team.abbr}|${game.home.team.abbr}`));
    const scheduled = loadRealGames().find((game) => game.status === "scheduled");
    if (!live || !scheduled) throw new Error("The seed has no live game without a tape, or no scheduled game.");
    expect(await getNbaGameTape(live.date, live.id)).toBeNull();
    expect(await getNbaGameTape(scheduled.date, scheduled.id)).toBeNull();
  });

  it("reads a final tape and an empty scheduled night for the live Matchup route", async () => {
    const final = await getLiveMatchup("2026-12-23", "sas-bkn");
    expect(final?.live?.status).toBe("final");
    expect(final?.live?.plays?.length).toBeGreaterThan(0);
    expect(final?.games.some((game) => game.id === "sas-bkn" && game.status === "final")).toBe(true);

    const saved = new Set(readNbaPlayTapes().filter((row) => row.plays.length > 0).map((row) => `${row.date}|${row.away}|${row.home}`));
    const live = loadRealGames().find((game) => game.status === "live" && !saved.has(`${game.date}|${game.away.team.abbr}|${game.home.team.abbr}`));
    const scheduled = loadRealGames().find((game) => game.status === "scheduled");
    if (!live || !scheduled) throw new Error("The seed has no live game without a tape, or no scheduled game.");
    const empty = await getLiveMatchup(scheduled.date, scheduled.id);
    expect(empty?.live).toBeNull();
    expect(empty?.games.some((game) => game.id === scheduled.id && game.status === "scheduled")).toBe(true);
    const open = await getLiveMatchup(live.date, live.id);
    expect(open?.live?.status).toBe("live");
    expect(open?.live?.missing).toBe("no-plays");
    expect(await getLiveMatchup("2026-12-23", "not-a-game")).toBeNull();
  });

  it("packs college Leaders from the seed props, and an empty night stays empty", async () => {
    const lined = await getNightLeaders("cbb", "2026-12-22");
    expect(lined.props.length).toBeGreaterThan(0);
    expect(lined.players.some((player) => player[0] === "cbb-4711255")).toBe(true);
    expect((await getNightLeaders("cbb", "2026-11-02")).props).toEqual([]);
    expect((await getPlayerNightView("cbb", "2026-12-22", "cbb-4711255")).research).toEqual([]);
  });
});
