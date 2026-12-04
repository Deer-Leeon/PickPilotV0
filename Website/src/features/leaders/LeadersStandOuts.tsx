import { Suspense } from "react";
import { StandOutList } from "@/components/ui/StandOutList";
import type { LeaderRow } from "@/data/types";
import { DEFAULT_LEADER_WINDOW, LEADER_FILTERS, LEADER_WINDOWS, rankLeaders, selectLeaders } from "@/lib/research/leaders";
import { leaderStandOuts } from "@/lib/research/standOuts/leaders";
import { classicLinks } from "@/lib/routes";
import { CategoryStandOuts, type LeaderStandOutLists } from "./CategoryStandOuts";

interface LeadersStandOutsProps {
  league: string;
  /** Every posted leader row for the slate. */
  rows: readonly LeaderRow[];
}

/**
 * What stands out on the Leaders board, read from the rows the board shows.
 * The list for every category and sample is worked out here, on the server,
 * so the browser only has to pick the one in the URL. Until the URL is read,
 * the default board's list is shown.
 */
export function LeadersStandOuts({ league, rows }: LeadersStandOutsProps) {
  const links = classicLinks(league);
  const lists = Object.fromEntries(
    LEADER_WINDOWS.map((window) => {
      const ranked = rankLeaders(rows, window);
      const byFilter = LEADER_FILTERS.map((filter) => [
        filter,
        leaderStandOuts(
          selectLeaders(ranked, filter).map(({ row }) => row),
          window,
          links,
        ),
      ]);
      return [window, Object.fromEntries(byFilter)];
    }),
  ) as LeaderStandOutLists;

  return (
    <Suspense fallback={<StandOutList items={lists[DEFAULT_LEADER_WINDOW].ALL} />}>
      <CategoryStandOuts lists={lists} />
    </Suspense>
  );
}
