import { describe, expect, it } from "vitest";
import { readSavedCbbFromFiles, savedCbbForStudio } from "../savedCbbLoad";
import { buildCbbSharedFile } from "./build";
import { collectCbbShared } from "./collect";

describe("college Studio files", () => {
  const saved = savedCbbForStudio(readSavedCbbFromFiles());

  it("drops plays before a page file is built", () => {
    expect(readSavedCbbFromFiles().plays.length).toBeGreaterThan(0);
    expect(saved.plays).toEqual([]);
  });

  it("lists college nights, Duke, and a search player from the seed", () => {
    const shell = buildCbbSharedFile(saved, "shell");
    expect(shell.season.nights.length).toBeGreaterThan(0);
    expect(shell.season.teams.some((team) => team.id === "cbb-150" && team.fullName === "Duke Blue Devils")).toBe(true);
    expect(shell.records.length).toBeGreaterThan(0);
    expect(shell.playerNights).toEqual([]);

    const search = buildCbbSharedFile(saved, "search");
    expect(search.players.length).toBeGreaterThan(0);
    expect(search.players.every((player) => player.id.startsWith("cbb-") && player.teamId.startsWith("cbb-") && player.headshotKey === null)).toBe(true);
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
  });

  it("packs a club conference from the standing when the team row left it blank", () => {
    const blank = { ...saved, teams: saved.teams.map((team) => ({ ...team, conference: null })) };
    const season = buildCbbSharedFile(blank, "season");
    expect(season.teams.some((team) => team.id === "cbb-150" && team.conference === "Atlantic Coast")).toBe(true);
  });

  it("names each shared file once", () => {
    const names: string[] = [];
    const files = collectCbbShared(saved, (file) => names.push(file.hash));
    expect(Object.keys(files).sort()).toEqual(["search", "season", "shell"]);
    expect(new Set(names).size).toBe(3);
  });
});
