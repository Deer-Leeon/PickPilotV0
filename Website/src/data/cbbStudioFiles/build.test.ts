import { describe, expect, it } from "vitest";
import { readSavedCbbFromFiles, savedCbbForStudio } from "../savedCbbLoad";
import { buildCbbClubFile, buildCbbClubTotals, buildCbbGameTape, buildCbbSharedFile, cbbClubIds, cbbGameTapeKeys } from "./build";
import { collectCbbShared } from "./collect";

describe("college Studio files", () => {
  const full = readSavedCbbFromFiles();
  const saved = savedCbbForStudio(full);

  it("drops plays before a page file is built", () => {
    expect(full.plays.length).toBeGreaterThan(0);
    expect(saved.plays).toEqual([]);
  });

  it("lists college nights, Duke, and a search player from the seed", () => {
    const shell = buildCbbSharedFile(saved, "shell");
    expect(shell.season.nights.length).toBeGreaterThan(0);
    expect(shell.season.teams.some((team) => team.id === "cbb-150" && team.fullName === "Duke Blue Devils")).toBe(true);
    expect(shell.records.length).toBeGreaterThan(0);
    expect(shell.playerNights).toEqual(["2026-12-22"]);

    const search = buildCbbSharedFile(saved, "search");
    expect(search.players.length).toBeGreaterThan(0);
    expect(search.players.every((player) => player.id.startsWith("cbb-") && player.teamId.startsWith("cbb-") && player.headshotKey === null)).toBe(true);
    expect(search.players.some((player) => player.id === "cbb-4711255" && player.name === "Jeremy Fears Jr." && player.teamId === "cbb-127")).toBe(true);
    expect(search.trends).toEqual([]);

    const season = buildCbbSharedFile(saved, "season");
    expect(season.games.length).toBe(saved.games.length);
    expect(season.teams.some((team) => team.id === "cbb-150" && team.conference === "Atlantic Coast")).toBe(true);
    expect(season.games.some((game) => game.away.rank != null || game.home.rank != null)).toBe(true);
    expect(season.games.some((game) => game.neutral === true)).toBe(true);
    expect(season.games.some((game) => game.markets !== null)).toBe(true);
    expect(season.games.some((game) => game.markets === null)).toBe(true);
    expect(season.games.filter((game) => game.markets !== null).every((game) => game.lineFeed === "odds")).toBe(true);
    expect(season.games.filter((game) => game.markets === null).every((game) => game.lineFeed === undefined)).toBe(true);
    expect(season.games.every((game) => game.network === "")).toBe(true);
    expect(season.games.some((game) => game.venue.name === "Cameron Indoor Stadium" && game.venue.city === "Durham" && game.venue.state === "NC")).toBe(true);
    expect(season.games.some((game) => game.id === "cbb-2390-cbb-57" && game.venue.city === "Tampa" && game.venue.state === "FL")).toBe(true);
    expect(JSON.stringify(season)).not.toContain("plays");
  });

  it("packs a club conference from the standing when the team row left it blank", () => {
    const blank = { ...saved, teams: saved.teams.map((team) => ({ ...team, conference: null })) };
    const season = buildCbbSharedFile(blank, "season");
    expect(season.teams.some((team) => team.id === "cbb-150" && team.conference === "Atlantic Coast")).toBe(true);
  });

  it("packs polls, a club box, and a game tape with halves", () => {
    const polls = buildCbbSharedFile(full, "polls");
    expect(polls.polls.length).toBeGreaterThan(0);
    expect(polls.polls[0]?.ranks.length).toBeGreaterThan(0);

    const clubId = cbbClubIds(full)[0];
    expect(clubId).toBeDefined();
    const club = buildCbbClubFile(full, clubId!);
    expect(club?.logs.length).toBeGreaterThan(0);
    expect(club?.logs.every((row) => `cbb-${row.team}` === clubId)).toBe(true);

    const tapeKey = cbbGameTapeKeys(full).find((key) => (buildCbbGameTape(full, key.date, key.gameId)?.plays.length ?? 0) > 0);
    expect(tapeKey).toBeDefined();
    const tape = buildCbbGameTape(full, tapeKey!.date, tapeKey!.gameId);
    expect(tape).not.toBeNull();
    expect(tape?.plays.length).toBeGreaterThan(0);
    expect(tape?.plays.some((play) => play.shooting)).toBe(true);
    expect(tape?.plays.some((play) => play.names.length > 0)).toBe(true);
    expect((tape?.awayHalves?.length ?? 0) + (tape?.homeHalves?.length ?? 0)).toBeGreaterThan(0);
  });

  it("leaves a club with no saved box absent, not an empty roster", () => {
    const boxed = new Set(cbbClubIds(full));
    const missing = full.teams.map((team) => `cbb-${team.id}`).find((id) => !boxed.has(id));
    expect(missing).toBeDefined();
    expect(buildCbbClubFile(full, missing!)).toBeNull();
  });

  it("packs club-game totals, and leaves box figures null when a club has no boxes", () => {
    const totals = buildCbbClubTotals(full);
    expect(totals.games.length).toBeGreaterThan(0);
    const seattle = totals.games.filter((row) => row.teamId === "cbb-2547");
    expect(seattle.length).toBeGreaterThan(0);
    expect(seattle.some((row) => row.reb !== null && row.ast !== null && row.fg3m !== null)).toBe(true);
    const boxed = new Set(cbbClubIds(full));
    const unboxed = totals.games.find((row) => !boxed.has(row.teamId));
    expect(unboxed).toBeDefined();
    expect(unboxed?.score).toBeGreaterThan(0);
    expect(unboxed?.reb).toBeNull();
    expect(unboxed?.ast).toBeNull();
    expect(unboxed?.fg3m).toBeNull();
    expect(buildCbbSharedFile(full, "club-totals").games).toEqual(totals.games);
  });

  it("names each shared file once, and packs club and game files from the full save", () => {
    const names: string[] = [];
    const files = collectCbbShared(full, (file) => names.push(file.hash));
    expect(files.shell).toBeDefined();
    expect(files.search).toBeDefined();
    expect(files.season).toBeDefined();
    expect(files.polls).toBeDefined();
    expect(files["club-totals"]).toBeDefined();
    expect(Object.keys(files).some((key) => key.startsWith("club/"))).toBe(true);
    expect(Object.keys(files).some((key) => key.startsWith("game/"))).toBe(true);
    expect(files["props/2026-12-22"]).toBeDefined();
    expect(files["leaders/2026-12-22"]).toBeDefined();
    expect(files["props/2026-11-02"]).toBeDefined();
    expect(new Set(names).size).toBe(names.length);
  });
});
