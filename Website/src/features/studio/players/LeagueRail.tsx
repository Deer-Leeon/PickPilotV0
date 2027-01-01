"use client";

import { useEffect } from "react";
import { usePropsParams } from "@/components/research/players/propsParams";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { routes } from "@/lib/routes";
import { urlNightDate } from "./pendingPlayer";
import { PerformerRail } from "./PerformerRail";
import { pauseIdlePrefetch, warmPlayer } from "./prefetchNights";
import { useRailRows } from "./railRowsStore";

/** Opens the night that performer actually played, then their research. */
function useOpenPerformer(dates: Readonly<Record<string, string>>, date: string, today: string) {
  const { setParams } = usePropsParams();
  return (id: string) => {
    pauseIdlePrefetch();
    const playedOn = dates[id];
    void setParams({
      player: id,
      date: playedOn === undefined ? (date === today ? null : date) : playedOn === today ? null : playedOn,
      game: null,
      only: null,
      q: null,
      cat: null,
      stat: null,
      compare: null,
    });
  };
}

/** The Players card's resting list. The column's stat does not change it. */
function performerHref(league: string, id: string, dates: Readonly<Record<string, string>>, date: string, today: string) {
  const playedOn = dates[id];
  const night = playedOn === undefined ? (date === today ? undefined : date) : playedOn === today ? undefined : playedOn;
  return routes.studioPlayers(league, id, night);
}

export function LeagueRail({ league, rows, dates, today }: { league: string; rows: readonly BoardRow[]; dates: Readonly<Record<string, string>>; today: string }) {
  const { params } = usePropsParams();
  const addressDate = urlNightDate(params.date, today);
  const open = useOpenPerformer(dates, addressDate, today);
  const publish = useRailRows((store) => store.publish);
  useEffect(() => publish(rows), [publish, rows]);
  return (
    <PerformerRail
      rows={rows}
      onOpen={open}
      hrefFor={(id) => performerHref(league, id, dates, addressDate, today)}
      onWarm={(playerId) => {
        const date = dates[playerId];
        if (date) void warmPlayer({ league, date, today, playerId });
      }}
    />
  );
}
