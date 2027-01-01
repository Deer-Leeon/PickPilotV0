"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Game, NightMatchup, PlayerResearch } from "@/data/types";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { loadPlayerFiles, researchFrom } from "./nightRequests";
import { mergePlayerResearch, researchOf } from "./playerNightStore";
import { mergeVisitedResearch } from "./visitedNights";

/**
 * Research for the night on screen: what the page came with, what was warmed
 * for the players `shown`, then the named player's own file when neither has
 * him. `settled` names the
 * players who were asked for, so one with no research is not still loading.
 */
export function useNightResearch({
  league,
  date,
  version,
  games,
  matchups,
  researchById,
  namedId,
  shown,
  loadedPlayer,
  active,
}: {
  league: string;
  date: string;
  version: string;
  games: readonly Game[];
  matchups: readonly NightMatchup[];
  researchById: Readonly<Record<string, PlayerResearch>>;
  namedId: string | null;
  /** The players whose research is drawn. Others wait in the held night until they are opened. */
  shown: readonly string[];
  loadedPlayer: string | null;
  /** False while the address names another night, so nothing is loaded for this one. */
  active: boolean;
}) {
  const router = useRouter();
  const token = `${date}:${version}`;
  const [state, setState] = useState<{ token: string; research: Readonly<Record<string, PlayerResearch>>; settled: ReadonlySet<string> }>({
    token,
    research: researchById,
    settled: new Set(),
  });
  let current = state;
  if (state.token !== token) current = { token, research: researchById, settled: new Set() };
  else {
    const research = mergePlayerResearch(state.research, researchOf(researchById, shown));
    if (research !== state.research) current = { ...state, research };
  }
  if (current !== state) setState(current);
  const { research, settled } = current;
  const missing = active && namedId && namedId !== loadedPlayer && !research[namedId] && !settled.has(namedId) ? namedId : null;

  useEffect(() => {
    if (!missing) return;
    let cancelled = false;
    void loadPlayerFiles(league, date, version, missing).then((files) => {
      if (cancelled) return;
      if (files === null) {
        // The file is gone or the request failed. The server page has its own way to that player.
        router.refresh();
        return;
      }
      const incoming = researchFrom(files, { games, matchups });
      mergeVisitedResearch(date, version, incoming);
      setState((now) =>
        now.token === token ? { ...now, research: mergePlayerResearch(now.research, incoming), settled: new Set(now.settled).add(missing) } : now,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [missing, league, date, version, token, games, matchups, router]);

  const board = useMemo(() => broadcastPropBoard([...games], [...matchups], new Map(Object.entries(research))), [games, matchups, research]);
  return { research, settled, board };
}
