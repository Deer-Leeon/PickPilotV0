"use client";

import { Suspense } from "react";
import type { Game, SlateDate } from "@/data/types";
import { leaderStandOuts } from "@/lib/research/standOuts/leaders";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { filterStudioLeaders, rankStudioLeaders } from "@/lib/research/studio/studioLeaders";
import { studioLinks } from "@/lib/routes";
import { StandOutList } from "@/components/ui/StandOutList";
import { useStudioLeaders, useStudioLeadersView } from "../studioParams";
import { useLeaderRows } from "./leaderRowsStore";

interface StudioLeadersStandOutsProps {
  league: string;
  dates: readonly SlateDate[];
  games: readonly Pick<Game, "id" | "date" | "startsAt">[];
  /** The findings for the address, worked out on the server. */
  items: readonly StandOut[];
}

/**
 * Studio Leaders' Stand Outs. The server's findings come with the page. Once
 * the board is on screen they are worked out from its rows, with the same
 * date, game, market, window and Grade A choice, so changing any of them
 * changes the panel too. Only the search box is left out.
 */
export function StudioLeadersStandOuts(props: StudioLeadersStandOutsProps) {
  return (
    <Suspense fallback={<StandOutList items={props.items} />}>
      <FromBoard {...props} />
    </Suspense>
  );
}

function FromBoard({ league, dates, games, items }: StudioLeadersStandOutsProps) {
  const rows = useLeaderRows((state) => state.rows);
  const { selectedDate, today, gameId } = useStudioLeaders(dates, games);
  const { window, market, gradeA } = useStudioLeadersView();
  if (rows === null || (rows[0] && rows[0].date !== selectedDate)) return <StandOutList items={items} />;
  const ranked = rankStudioLeaders(filterStudioLeaders(rows, { date: selectedDate, gameId, market, gradeA }), window);
  return <StandOutList items={leaderStandOuts(ranked, window, studioLinks(league, selectedDate === today ? undefined : selectedDate, selectedDate))} />;
}
