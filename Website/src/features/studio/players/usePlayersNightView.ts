"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Game, NightMatchup, PlayerResearch } from "@/data/types";
import { unpackBoardRows, type PackedBoardRow } from "@/lib/research/broadcast/boardRowPack";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { nightIsCurrent } from "./playerNightStore";
import { urlNightDate } from "./pendingPlayer";
import { peekVisitedNight, subscribeVisitedNights, visitedNightGeneration } from "./visitedNights";

/** One night as the server or the browser's own memory holds it. */
export interface PlayersNight {
  date: string;
  today: string;
  version: string;
  games: readonly Game[];
  matchups: readonly NightMatchup[];
  rows: readonly BoardRow[];
  research: Readonly<Record<string, PlayerResearch>>;
}

/** The night as it arrives from the server. */
export type ServerNight = Omit<PlayersNight, "rows"> & { rows: readonly PackedBoardRow[] };

/**
 * The night the screen should draw: the server's, or a held night the address
 * already names. A refresh changes only the server's, so the night on screen
 * stays until its new numbers have arrived.
 */
export function usePlayersNightView({ server: sent, loadedPlayer, queryDate, namedId }: { server: ServerNight; loadedPlayer: string | null; queryDate: string | null; namedId: string | null }) {
  const server = useMemo((): PlayersNight => ({ ...sent, rows: unpackBoardRows(sent.rows) }), [sent]);
  const serverAgrees = nightIsCurrent(server, queryDate);
  const urlDate = urlNightDate(queryDate, server.today);
  useSyncExternalStore(subscribeVisitedNights, visitedNightGeneration, serverNightGeneration);
  const visited = peekVisitedNight(urlDate);
  const held = serverAgrees ? null : visited;
  // The server's night, with the players a hover or a search has loaded onto it since.
  const warmed = visited?.version === server.version ? visited.research : null;
  const current = useMemo((): PlayersNight => (warmed ? { ...server, research: { ...server.research, ...warmed } } : server), [server, warmed]);
  const night = held ?? current;
  return {
    urlDate,
    nightAgrees: serverAgrees || held !== null,
    night,
    loadedPlayer: held ? (namedId && held.research[namedId] ? namedId : null) : loadedPlayer,
  };
}

function serverNightGeneration() {
  return 0;
}
