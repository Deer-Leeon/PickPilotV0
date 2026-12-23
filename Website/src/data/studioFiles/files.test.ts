import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { fromPlayerFile, playerFileNames, type PlayerFile, type PlayerNightFile } from "@/lib/research/broadcast/playerFile";
import { packBoardRows, unpackBoardRows } from "@/lib/research/broadcast/boardRowPack";
import { boardRows, postedBoardProps } from "@/lib/research/broadcast/playerBoard";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { packGames, packShellSeason, shellGames, unpackGames } from "@/lib/shellSeason";
import { loadRealGames } from "../fixtures/nba/realSchedule";
import { buildPlayerNight, buildSharedFile, studioNights } from "./build";
import { collectNight } from "./collect";
import { decodeStudioFile, encodeStudioFile, newerManifest, parseStudioManifest, SHARED_KEYS, STUDIO_FILES_FORMAT, type StudioManifest } from "./format";
import { openStudioPack, writeStudioPack } from "./pack";

const DATE = "2026-12-20";
const dir = mkdtempSync(join(tmpdir(), "studio-pack-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** What a value is after JSON, with a missing field and an undefined one treated alike. */
const strip = (value: unknown): unknown => JSON.parse(JSON.stringify(value, (_key, entry) => {
  if (typeof entry === "number" && !Number.isFinite(entry)) throw new Error("A number JSON cannot carry.");
  return entry as unknown;
}));

describe("a night's files", () => {
  const built = buildPlayerNight(DATE);
  const { files: count } = writeStudioPack(dir, (sink) => ({ revision: 1, files: collectNight(DATE, sink) }), STUDIO_FILES_FORMAT);
  const pack = openStudioPack(dir)!;
  const read = <T,>(name: string) => decodeStudioFile<T>(pack.read(name)!);
  const night = read<PlayerNightFile>(pack.manifest.files[`night/${DATE}`]!);

  it("reads back what was worked out", () => {
    expect(count).toBeGreaterThan(built.players.size);
    expect({ ...night, players: undefined }).toEqual(strip(built.board));
    for (const [id, player] of built.players) expect(read<PlayerFile>(night.players[id]!)).toEqual(strip(player));
  });

  it("puts a player's game and rosters back, with the player across from him", () => {
    const id = Object.keys(night.partners)[0]!;
    const names = playerFileNames(night, id);
    expect(names).toEqual([night.players[id], night.players[night.partners[id]!]]);
    const research = fromPlayerFile(read<PlayerFile>(names[0]!), night);
    expect(research?.player.id).toBe(id);
    expect(night.games).toContain(research?.game);
    expect(fromPlayerFile(read<PlayerFile>(names[0]!), { games: [], matchups: [] })).toBeNull();
  });

  it("sends board rows that open to the same numbers", () => {
    const research = new Map([...built.players.values()].flatMap((file) => fromPlayerFile(file, built.board) ?? []).map((item) => [item.player.id, item]));
    const rows = boardRows(broadcastPropBoard(built.board.games, built.board.matchups, research), postedBoardProps(Object.fromEntries(research)));
    expect(rows.length).toBeGreaterThan(50);
    expect(unpackBoardRows(packBoardRows(rows))).toEqual(rows);
    expect(night.rows).toEqual(packBoardRows(rows));
  });

  it("answers a missing file with null", () => {
    expect(pack.read("nothing")).toBeNull();
    expect(openStudioPack(join(dir, "nowhere"))).toBeNull();
  });
});

describe("shared files", () => {
  it.each(SHARED_KEYS)("%s survives being stored", (key) => {
    const value = buildSharedFile(key);
    expect(decodeStudioFile(encodeStudioFile(value).body)).toEqual(strip(value));
  });

  it("rebuilds the season's games exactly", () => {
    const games = loadRealGames(2026);
    expect(unpackGames(packGames(games))).toEqual(games);
    expect(shellGames(packShellSeason(games)).map((game) => [game.date, game.id, game.startsAt])).toEqual(games.map((game) => [game.date, game.id, game.startsAt]));
    expect(studioNights()).toContain(DATE);
  });
});

describe("the manifest", () => {
  const manifest = (revision: number): StudioManifest => ({ format: STUDIO_FILES_FORMAT, revision, files: {} });

  it("names the same data the same way", () => {
    const value = { teams: [], games: [] };
    expect(encodeStudioFile(value).hash).toBe(encodeStudioFile({ ...value }).hash);
  });

  it("is ignored when it is broken or in another format", () => {
    expect(parseStudioManifest(JSON.stringify(manifest(3)))?.revision).toBe(3);
    expect(parseStudioManifest(JSON.stringify({ ...manifest(3), format: 0 }))).toBeNull();
    expect(parseStudioManifest("<html>")).toBeNull();
  });

  it("is the later of Storage and the deploy", () => {
    expect(newerManifest(manifest(3), manifest(2))?.revision).toBe(3);
    expect(newerManifest(null, manifest(2))?.revision).toBe(2);
  });
});
