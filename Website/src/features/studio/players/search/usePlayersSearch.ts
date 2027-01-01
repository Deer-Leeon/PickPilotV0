"use client";

import { useEffect, useMemo } from "react";
import type { PropsParams } from "@/components/research/players/propsParams";
import type { PropSelection } from "@/components/research/players/usePropSelection";
import { useRecentStore } from "@/components/shell/recentStore";
import type { Team } from "@/data/types";
import { BOARD_NIGHT_PATCH, chartSamplePatch } from "@/lib/research/broadcast/boardFilters";
import type { BoardRow, BoardStat } from "@/lib/research/broadcast/playerBoard";
import { expandPatch, otherNightPatch, statPatch, type ColumnGame } from "@/lib/research/broadcast/playersColumn";
import { buildSlateIndex, type SlateIndex } from "@/lib/search/slateIndex";
import { recentHits, recentOf, type SlateContext, type SlateHit } from "@/lib/search/slateSearch";
import { loadSearchIndex, useSearchIndex, useSearchStatus } from "../../shared/searchIndexStore";
import { useStudioGames, useStudioRevision } from "../../shell/StudioGames";
import { pauseIdlePrefetch, warmPlayer } from "../prefetchNights";
import { whenIdle } from "../useWarmPlayers";

export type SearchPatch = Record<string, string | null | undefined>;

/** What a search field and its results need, on the board or in the column. */
export interface PlayersSearch {
  query: string;
  setQuery: (query: string) => void;
  recent: readonly SlateHit[];
  /** Whether players on other nights can be found yet. */
  league: "loading" | "ready" | "failed";
  load: () => void;
  pick: (hit: SlateHit) => void;
  hrefFor: (hit: SlateHit) => string;
  warm: (hit: SlateHit) => void;
}

/** Everything the search can find from one night. */
export interface SearchSource {
  index: SlateIndex;
  context: SlateContext;
  league: PlayersSearch["league"];
  load: () => void;
  remember: (pick: { kind: "player" | "team"; id: string }) => void;
  /** The address change that opens a result. */
  patchFor: (hit: SlateHit) => SearchPatch;
  /** A result on another night, with the stat and sample the query asked for. */
  elsewhere: (hit: SlateHit) => SearchPatch;
  href: (patch: SearchPatch) => string;
  warm: (hit: SlateHit) => void;
  go: (hit: SlateHit, patch: SearchPatch) => void;
  /** The stats on offer. */
  offered: readonly BoardStat[];
}

/** This night and, once loaded, the rest of the season, shared by the board's search and the column's. */
export function useSearchSource({
  league,
  date,
  today,
  games,
  rows,
  stat,
  offered,
  state: { setParams },
  pick,
  href,
}: {
  league: string;
  date: string;
  today: string;
  games: readonly ColumnGame[];
  rows: readonly BoardRow[];
  stat: BoardStat;
  offered: readonly BoardStat[];
  state: PropsParams;
  pick: PropSelection;
  href: (patch: SearchPatch) => string;
}): SearchSource {
  const revision = useStudioRevision();
  const season = useStudioGames();
  const loaded = useSearchIndex();
  const status = useSearchStatus();
  const searches = useRecentStore((store) => store.searches);
  const remember = useRecentStore((store) => store.rememberSearch);

  useEffect(() => whenIdle(() => void loadSearchIndex(league, revision)), [league, revision]);

  const teams = useMemo(() => {
    const all = new Map<string, Team>();
    for (const game of season) for (const { team } of [game.away, game.home]) all.set(team.id, team);
    return [...all.values()];
  }, [season]);
  const index = useMemo(() => buildSlateIndex({ date, games, rows, teams, index: loaded }), [date, games, rows, teams, loaded]);
  const openGameId = pick.view.gameId;
  const context = useMemo(() => ({ today: date, stat, openGameId, recent: searches ?? [] }), [date, stat, openGameId, searches]);

  const asked = (hit: SlateHit) => (hit.kind === "player" && hit.stat) || stat;
  const sampleOf = (hit: SlateHit) => (hit.kind === "player" && hit.sample ? chartSamplePatch(hit.sample) : {});
  const elsewhere = (hit: SlateHit): SearchPatch => ({
    ...otherNightPatch({ date: hit.date, gameId: hit.gameId, playerId: hit.kind === "player" ? hit.id : null }, today, asked(hit), offered),
    ...BOARD_NIGHT_PATCH,
    ...sampleOf(hit),
  });
  const patchFor = (hit: SlateHit): SearchPatch => {
    if (hit.date !== date) return elsewhere(hit);
    if (hit.kind === "player") return { ...pick.playerPatch(hit.id, asked(hit)), ...sampleOf(hit), q: null };
    return { ...expandPatch(hit.gameId, pick.playerGame?.id ?? null), ...statPatch(asked(hit), offered, pick.playerGame ? (pick.selected?.prop?.stat ?? null) : undefined), q: null };
  };

  return {
    index,
    context,
    offered,
    league: loaded ? "ready" : status === "failed" ? "failed" : "loading",
    load: () => void loadSearchIndex(league, revision),
    remember,
    patchFor,
    elsewhere,
    href,
    go: (hit, patch) => {
      remember(recentOf(hit));
      if (hit.date !== date) pauseIdlePrefetch();
      void setParams(patch as Parameters<typeof setParams>[0], { history: "push" });
    },
    warm: (hit) => {
      if (hit.kind === "player") void warmPlayer({ league, date: hit.date, today, playerId: hit.id });
    },
  };
}

/** One search over the shared source. */
export function usePlayersSearch(source: SearchSource, { query, setQuery, patchFor = source.patchFor }: { query: string; setQuery: (query: string) => void; patchFor?: (hit: SlateHit) => SearchPatch }): PlayersSearch {
  const { index, context } = source;
  const recent = useMemo(() => recentHits(index, context), [index, context]);
  return {
    query,
    setQuery,
    recent,
    league: source.league,
    load: source.load,
    pick: (hit) => source.go(hit, patchFor(hit)),
    hrefFor: (hit) => source.href(patchFor(hit)),
    warm: source.warm,
  };
}
