import { Suspense } from "react";
import { StandOutList } from "@/components/ui/StandOutList";
import type { SlateDate } from "@/data/types";
import { slateStandOuts, type SlateBoardGame } from "@/lib/research/standOuts/slate";
import { classicLinks } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";
import { SlateDateStandOuts } from "./SlateDateStandOuts";

interface GamesStandOutsProps {
  league: string;
  dates: readonly SlateDate[];
  /** Every game on the slate with its lines and rotations, whatever its date. */
  games: readonly SlateBoardGame[];
}

/**
 * What stands out on the Games board: the same list as Studio's board. The
 * stand-outs for every date are worked out here, on the server, so the
 * browser only has to pick the list for the date in the URL. Until the URL is
 * read, today's list is shown.
 */
export function GamesStandOuts({ league, dates, games }: GamesStandOutsProps) {
  const links = classicLinks(league);
  const byDate = Object.fromEntries(
    dates.map(({ date }) => [
      date,
      slateStandOuts(
        games.filter(({ game }) => game.date === date),
        links,
      ),
    ]),
  );

  return (
    <Suspense fallback={<StandOutList items={byDate[defaultSlateDate(dates)] ?? []} />}>
      <SlateDateStandOuts dates={dates} byDate={byDate} />
    </Suspense>
  );
}
