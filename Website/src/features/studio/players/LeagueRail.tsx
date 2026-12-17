"use client";

import { usePropsParams } from "@/components/research/players/propsParams";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { routes } from "@/lib/routes";
import { PerformerRail } from "./PerformerRail";

/** Opens the night that performer actually played, then their research. */
export function useOpenPerformer(dates: Readonly<Record<string, string>>, date: string, today: string) {
  const { setParams } = usePropsParams();
  return (id: string) => {
    const playedOn = dates[id];
    void setParams({
      player: id,
      date: playedOn === undefined ? (date === today ? null : date) : playedOn === today ? null : playedOn,
      game: null,
      stat: null,
      compare: null,
    });
  };
}

/** The Players card's resting list. Search and the stat chips do not change it. */
export function performerHref(league: string, id: string, dates: Readonly<Record<string, string>>, date: string, today: string) {
  const playedOn = dates[id];
  const night = playedOn === undefined ? (date === today ? undefined : date) : playedOn === today ? undefined : playedOn;
  return routes.studioPlayers(league, id, night);
}

export function LeagueRail({
  league,
  rows,
  dates,
  date,
  today,
}: {
  league: string;
  rows: readonly BoardRow[];
  dates: Readonly<Record<string, string>>;
  date: string;
  today: string;
}) {
  const open = useOpenPerformer(dates, date, today);
  return <PerformerRail rows={rows} onOpen={open} hrefFor={(id) => performerHref(league, id, dates, date, today)} />;
}
