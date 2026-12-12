"use client";

import { Suspense } from "react";
import type { Game, SlateDate } from "@/data/types";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { matchupViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { STUDIO_MATCHUP_DEFAULTS } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";
import { StandOutList } from "@/components/ui/StandOutList";
import { useStudioDate, useStudioMatchup, useStudioMatchupView } from "../studioParams";

interface StudioStandOutsProps {
  dates: readonly SlateDate[];
  /** Needed to find a date's first game when the lists are by game. */
  games: readonly Pick<Game, "id" | "date" | "startsAt">[];
  /** Whether the lists are keyed by slate date, or by game, sample and duel stat (`matchupViewKey`). */
  by: "date" | "gameView";
  lists: Readonly<Record<string, readonly StandOut[]>>;
}

/**
 * Studio's Stand Outs for the page in view. Every list is worked out on the
 * server; this picks the one for the date, game, sample and stat in the URL,
 * with the same hooks the page uses, so the panel and the page always agree.
 * Until the URL is read it shows tonight's list.
 */
export function StudioStandOuts(props: StudioStandOutsProps) {
  const fallback = defaultKey(props);
  return (
    <Suspense fallback={<StandOutList items={props.lists[fallback] ?? []} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl({ dates, games, by, lists }: StudioStandOutsProps) {
  const { selectedDate } = useStudioDate(dates);
  const { gameId } = useStudioMatchup(dates, games);
  const { sample, stat } = useStudioMatchupView();
  const key = by === "date" ? selectedDate : gameId ? matchupViewKey(gameId, sample, stat) : "";
  return <StandOutList items={lists[key] ?? []} />;
}

function defaultKey({ dates, games, by }: StudioStandOutsProps): string {
  const date = defaultSlateDate(dates);
  if (by === "date") return date;
  const first = [...games].filter((game) => game.date === date).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]?.id ?? "";
  return matchupViewKey(first, STUDIO_MATCHUP_DEFAULTS.window, STUDIO_MATCHUP_DEFAULTS.stat);
}
