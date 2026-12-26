import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { fromPlayerFile, playerFileNames, type PlayerFile, type PlayerNightFile } from "@/lib/research/broadcast/playerFile";
import { packBoardRows, unpackBoardRows } from "@/lib/research/broadcast/boardRowPack";
import { boardRows, postedBoardProps } from "@/lib/research/broadcast/playerBoard";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { packGames, packShellSeason, shellGames, unpackGames } from "@/lib/shellSeason";
import type { SavedPlay, SavedPlayGame } from "../fixtures/nba/realPlays";
import { loadRealGames } from "../fixtures/nba/realSchedule";
import type { Game } from "../types";
import { buildNbaGameTape, buildPlayerNight, buildSharedFile, nbaGameTapeKeys, readNbaPlayTapes, studioNights } from "./build";
import { collectLive, collectNight, collectSeason, collectTapes } from "./collect";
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

function play(order: number): SavedPlay {
  return {
    order,
    type: "Jumpball",
    text: "Tip",
    homeScore: 0,
    awayScore: 0,
    period: 1,
    clock: "12:00",
    scoring: false,
    shooting: false,
    scoreValue: 0,
    pointsAttempted: null,
    team: null,
    x: null,
    y: null,
    participants: [],
    names: [],
  };
}

function constructedTape(game: Game, plays: SavedPlay[]): SavedPlayGame {
  return {
    vendorId: 1,
    date: game.date,
    away: game.away.team.abbr,
    home: game.home.team.abbr,
    held: "live",
    plays,
  };
}

function seedGame(status: Game["status"]): Game {
  const game = loadRealGames().find((row) => row.status === status);
  if (!game) throw new Error(`The seed has no ${status} NBA game.`);
  return game;
}

describe("one game's tape", () => {
  it("returns the SAS–BKN seed tape, and null when the game has no packed tape", () => {
    const tape = buildNbaGameTape("2026-12-23", "sas-bkn");
    const seed = readNbaPlayTapes().find((row) => row.date === "2026-12-23" && row.away === "SAS" && row.home === "BKN");
    expect(tape).toEqual({ gameId: "sas-bkn", date: "2026-12-23", away: "SAS", home: "BKN", plays: seed?.plays });
    expect(tape?.plays.length).toBeGreaterThan(0);
    expect(buildNbaGameTape("2026-12-25", "mia-bos")).toBeNull();
    expect(buildNbaGameTape("2026-12-25", "sas-nyk")).toBeNull();
    expect(buildNbaGameTape("2026-10-20", "bos-det")).toBeNull();
  });

  it("packs a constructed live tape, and leaves a scheduled game and an empty live tape out", () => {
    const live = seedGame("live");
    const scheduled = seedGame("scheduled");
    const liveTape = constructedTape(live, [play(1)]);
    const scheduledTape = constructedTape(scheduled, [play(1)]);
    const emptyLive = constructedTape(live, []);
    const withLive = [...readNbaPlayTapes(), liveTape];
    const withScheduled = [...readNbaPlayTapes(), scheduledTape];
    const withEmpty = [...readNbaPlayTapes(), emptyLive];

    expect(nbaGameTapeKeys(withLive)).toContainEqual({ date: live.date, gameId: live.id });
    expect(buildNbaGameTape(live.date, live.id, withLive)).toEqual({
      gameId: live.id,
      date: live.date,
      away: live.away.team.abbr,
      home: live.home.team.abbr,
      plays: liveTape.plays,
    });
    expect(buildNbaGameTape(scheduled.date, scheduled.id, withScheduled)).toBeNull();
    expect(nbaGameTapeKeys(withScheduled).some((key) => key.date === scheduled.date && key.gameId === scheduled.id)).toBe(false);
    expect(buildNbaGameTape(live.date, live.id, withEmpty)).toBeNull();
    expect(nbaGameTapeKeys(withEmpty).some((key) => key.date === live.date && key.gameId === live.id)).toBe(false);
  });

  it("names one game file per seed tape, and leaves plays off the night files", () => {
    const tapeFiles = collectTapes(() => {});
    expect(Object.keys(tapeFiles).sort()).toEqual([
      "game/2026-12-23/chi-mia",
      "game/2026-12-23/den-lal",
      "game/2026-12-23/ind-phx",
      "game/2026-12-23/okc-nop",
      "game/2026-12-23/sas-bkn",
    ]);
    const bodies = new Map<string, Buffer>();
    const files = collectSeason((file) => bodies.set(file.hash, file.body));
    expect(Object.keys(files).filter((key) => key.startsWith("game/")).sort()).toEqual(Object.keys(tapeFiles).sort());
    const night = decodeStudioFile<Record<string, unknown>>(bodies.get(files["night/2026-12-23"]!)!);
    const matchup = decodeStudioFile<Record<string, unknown>>(bodies.get(files["matchup/2026-12-23"]!)!);
    expect(night).not.toHaveProperty("plays");
    expect(matchup).not.toHaveProperty("plays");
    const packed = decodeStudioFile<{ plays: unknown[] }>(bodies.get(files["game/2026-12-23/sas-bkn"]!)!);
    expect(packed.plays.length).toBeGreaterThan(0);
  }, 120_000);

  it("packs the season and only the live tapes for a live publish", () => {
    const files = collectLive(() => {});
    expect(Object.keys(files).sort()).toEqual(["season"]);
    expect(collectTapes(() => {}, true)).toEqual({});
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
