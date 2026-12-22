"use client";

import { Suspense } from "react";
import type { Game, LeaderRow, SlateDate } from "@/data/types";
import { leaderStandOuts } from "@/lib/research/standOuts/leaders";
import { STUDIO_LEADERS_DEFAULTS, filterStudioLeaders, rankStudioLeaders, type StudioLeaderFilter } from "@/lib/research/studio/studioLeaders";
import type { LeaderWindow } from "@/lib/research/leaders";
import { studioLinks } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";
import { StandOutList } from "@/components/ui/StandOutList";
import { useStudioLeaders, useStudioLeadersView } from "../studioParams";

interface StudioLeadersStandOutsProps {
  league: string;
  dates: readonly SlateDate[];
  games: readonly Pick<Game, "id" | "date" | "startsAt">[];
  /** Every posted leader row; the panel narrows them as the board does. */
  rows: readonly LeaderRow[];
}

/**
 * Studio Leaders' Stand Outs, worked out from the rows the board shows: the
 * same date, game, market, window and Grade A choice, read with the hooks the
 * page uses, so changing any of them changes the panel too. Only the search
 * box is left out. Until the URL is read it shows tonight's default board.
 */
export function StudioLeadersStandOuts(props: StudioLeadersStandOutsProps) {
  const today = defaultSlateDate(props.dates);
  const fallback = { date: today, gameId: null, market: STUDIO_LEADERS_DEFAULTS.market, gradeA: false };
  return (
    <Suspense fallback={<Board {...props} filter={fallback} window={STUDIO_LEADERS_DEFAULTS.window} dated={undefined} playerDate={today} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl(props: StudioLeadersStandOutsProps) {
  const { selectedDate, today, gameId } = useStudioLeaders(props.dates, props.games);
  const { window, market, gradeA } = useStudioLeadersView();
  return <Board {...props} filter={{ date: selectedDate, gameId, market, gradeA }} window={window} dated={selectedDate === today ? undefined : selectedDate} playerDate={selectedDate} />;
}

function Board({ league, rows, filter, window, dated, playerDate }: StudioLeadersStandOutsProps & { filter: StudioLeaderFilter; window: LeaderWindow; dated?: string; playerDate?: string }) {
  const ranked = rankStudioLeaders(filterStudioLeaders(rows, filter), window);
  return <StandOutList items={leaderStandOuts(ranked, window, studioLinks(league, dated, playerDate))} />;
}
