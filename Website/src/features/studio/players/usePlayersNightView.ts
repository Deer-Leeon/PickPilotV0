"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Game, NightMatchup, PlayerResearch } from "@/data/types";
import type { PackedBoardRow } from "@/lib/research/broadcast/boardRowPack";
import { readNightRows } from "@/lib/research/broadcast/playerNightView";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { broadcastPropBoard, pickBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { nightIsCurrent } from "./playerNightStore";
import { urlNightDate } from "./pendingPlayer";
import { peekVisitedNight, subscribeVisitedNights, visitedNightMark } from "./visitedNights";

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
 * stays until its new numbers have arrived. `shown` names the players whose
 * research is drawn. Research warmed for anyone else does not redraw the screen.
 */
export function usePlayersNightView({
  server: sent,
  loadedPlayer,
  queryDate,
  namedId,
  gameId,
}: {
  server: ServerNight;
  loadedPlayer: string | null;
  queryDate: string | null;
  namedId: string | null;
  gameId: string | null;
}) {
  const server = useMemo((): PlayersNight => ({ ...sent, rows: readNightRows(sent) }), [sent]);
  const serverAgrees = nightIsCurrent(server, queryDate);
  const urlDate = urlNightDate(queryDate, server.today);
  // Who is drawn comes from the rotations alone, so it is known before any research is read.
  const source = serverAgrees ? server : (peekVisitedNight(urlDate) ?? server);
  const { games, matchups } = source;
  const rotations = useMemo(() => broadcastPropBoard(games, matchups, new Map()), [games, matchups]);
  const shown = useMemo(() => {
    if (namedId == null) return [];
    const { playerId, partnerId } = pickBroadcastPlayer(rotations, { player: namedId, game: gameId });
    return [...new Set([namedId, playerId, partnerId].filter((id) => id != null))];
  }, [rotations, namedId, gameId]);
  useSyncExternalStore(subscribeVisitedNights, () => visitedNightMark(urlDate, shown), noNightMark);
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
    shown,
    loadedPlayer: held ? (namedId && held.research[namedId] ? namedId : null) : loadedPlayer,
  };
}

function noNightMark() {
  return "";
}
