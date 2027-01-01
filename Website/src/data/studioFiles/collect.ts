import type { PlayerNightFile } from "@/lib/research/broadcast/playerFile";
import { DEFAULT_SEASON } from "@/lib/season";
import { loadRealGames } from "../fixtures/nba/realSchedule";
import { buildNbaGameTape, buildNightFile, buildPlayerNight, buildSharedFile, nbaGameKey, nbaGameTapeKeys, readNbaPlayTapes, studioNights } from "./build";
import { SHARED_KEYS, encodeStudioFile, type EncodedFile, type StudioFileKey } from "./format";

/** Receives each file as it is built, so a full season is never held in memory. */
export type StudioFileSink = (file: EncodedFile) => void;

/** The league-wide files' names. */
export function collectShared(sink: StudioFileSink): Record<string, string> {
  const files: Record<string, string> = {};
  for (const key of SHARED_KEYS) {
    const file = encodeStudioFile(buildSharedFile(key));
    sink(file);
    files[key] = file.hash;
  }
  return files;
}

/** One night's files' names. The players' files come first, because the night's file names them. */
export function collectNight(date: string, sink: StudioFileSink): Record<string, string> {
  const { board, players } = buildPlayerNight(date);
  const names: PlayerNightFile["players"] = {};
  for (const [id, player] of players) {
    const file = encodeStudioFile(player);
    sink(file);
    names[id] = file.hash;
  }
  const files: Partial<Record<StudioFileKey, string>> = {};
  const put = (key: StudioFileKey, file: EncodedFile) => {
    sink(file);
    files[key] = file.hash;
  };
  put(`night/${date}`, encodeStudioFile({ ...board, players: names }));
  put(`leaders/${date}`, encodeStudioFile(buildNightFile("leaders", date)));
  put(`matchup/${date}`, encodeStudioFile(buildNightFile("matchup", date)));
  return files as Record<string, string>;
}

/** One file per live or final game that saved plays. A live publish packs only the games still on. */
export function collectTapes(sink: StudioFileSink, liveOnly = false): Record<string, string> {
  const tapes = readNbaPlayTapes();
  const files: Record<string, string> = {};
  const live = liveOnly ? new Set(loadRealGames(DEFAULT_SEASON).filter((game) => game.status === "live").map((game) => `${game.date}|${game.id}`)) : null;
  for (const { date, gameId } of nbaGameTapeKeys(tapes)) {
    const tape = buildNbaGameTape(date, gameId, tapes);
    if (!tape) continue;
    if (live && !live.has(`${date}|${gameId}`)) continue;
    const file = encodeStudioFile(tape);
    sink(file);
    files[nbaGameKey(date, gameId)] = file.hash;
  }
  return files;
}

/** The season scores and, when the plays changed, the live tapes. Night files wait for the next full round. */
export function collectLive(sink: StudioFileSink, tapes = true): Record<string, string> {
  const season = encodeStudioFile(buildSharedFile("season"));
  sink(season);
  return tapes ? { season: season.hash, ...collectTapes(sink, true) } : { season: season.hash };
}

/** Every file of the season. */
export function collectSeason(sink: StudioFileSink): Record<string, string> {
  return Object.assign(collectShared(sink), ...studioNights().map((date) => collectNight(date, sink)), collectTapes(sink));
}
