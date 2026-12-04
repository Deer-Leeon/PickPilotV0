"use client";

import { Suspense } from "react";
import { StandOutList } from "@/components/ui/StandOutList";
import type { Game, LeaderRow, SlateDate } from "@/data/types";
import { broadcastLeaders, type BroadcastLeadersFilter } from "@/lib/research/broadcast/leaders";
import { leaderStandOuts } from "@/lib/research/standOuts/leaders";
import { broadcastLinks } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";
import { useBroadcastDate } from "../broadcastParams";
import { useBroadcastLeadersParams } from "./leadersParams";

interface BroadcastLeadersStandOutsProps {
  league: string;
  dates: readonly SlateDate[];
  /** Every date's games, so a game in the URL counts only on its own date, as on the board. */
  games: readonly Game[];
  /** Every leader row; the panel narrows them as the board does. */
  rows: readonly LeaderRow[];
}

/**
 * Broadcast Leaders' Stand Outs, worked out from the rows the board shows:
 * the same date, game, category, sample and one-edge choice, read with the
 * page's hooks. Only the search is left out. Until the URL is read it shows
 * tonight's default board.
 */
export function BroadcastLeadersStandOuts(props: BroadcastLeadersStandOutsProps) {
  const today = defaultSlateDate(props.dates);
  const fallback: BroadcastLeadersFilter = { date: today, gameId: null, needle: "", sample: "season", category: "ALL", unique: false };
  return (
    <Suspense fallback={<Board {...props} filter={fallback} dated={undefined} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl(props: BroadcastLeadersStandOutsProps) {
  const { selectedDate, today } = useBroadcastDate(props.dates);
  const { params, category, sample, unique } = useBroadcastLeadersParams();
  const gameId = params.game && props.games.some((game) => game.id === params.game && game.date === selectedDate) ? params.game : null;
  const filter = { date: selectedDate, gameId, needle: "", sample, category, unique };
  return <Board {...props} filter={filter} dated={selectedDate === today ? undefined : selectedDate} />;
}

function Board({ league, rows, filter, dated }: BroadcastLeadersStandOutsProps & { filter: BroadcastLeadersFilter; dated?: string }) {
  const leaders = broadcastLeaders(rows, filter).map(({ row }) => row);
  const key = [filter.date, filter.gameId ?? "all", filter.category, filter.sample, filter.unique ? "one" : "every"].join(":");
  return <StandOutList key={key} items={leaderStandOuts(leaders, filter.sample, broadcastLinks(league, dated))} />;
}
