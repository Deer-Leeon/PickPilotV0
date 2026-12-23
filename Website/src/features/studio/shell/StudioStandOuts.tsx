"use client";

import { Suspense } from "react";
import type { Game, SlateDate } from "@/data/types";
import { standOutsIn, type PackedStandOuts } from "@/lib/research/standOuts/packStandOuts";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { matchupViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import type { PreviewText } from "@/lib/research/studio/preview";
import { STUDIO_MATCHUP_DEFAULTS } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";
import { StandOutList } from "@/components/ui/StandOutList";
import { StandOutOverview } from "../shared/preview/StandOutOverview";
import { useStudioDate, useStudioMatchup, useStudioMatchupView } from "../studioParams";

interface StudioStandOutsProps {
  dates: readonly SlateDate[];
  /** Needed to find a date's first game when the lists are by game. */
  games: readonly Pick<Game, "id" | "date" | "startsAt">[];
  /** Whether the lists are keyed by slate date, or by game, sample and duel stat (`matchupViewKey`). */
  by: "date" | "gameView";
  lists: PackedStandOuts;
  /** Matchup's overview for each game, shown above that game's stand-outs. */
  previews?: Readonly<Record<string, PreviewText>>;
}

/**
 * Studio's Stand Outs for the page in view. Every list is worked out on the
 * server; this picks the one for the date, game, sample and stat in the URL,
 * with the same hooks the page uses, so the panel and the page always agree.
 * Until the URL is read it shows tonight's list.
 */
export function StudioStandOuts(props: StudioStandOutsProps) {
  const fallback = defaultKey(props);
  const preview = props.previews?.[fallbackGameId(props)];
  return (
    <Suspense
      fallback={
        <StandOutBody preview={preview} items={standOutsIn(props.lists, fallback)} dense={props.previews != null} />
      }
    >
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl({ dates, games, by, lists, previews }: StudioStandOutsProps) {
  const { selectedDate } = useStudioDate(dates);
  const { gameId } = useStudioMatchup(dates, games);
  const { sample, stat } = useStudioMatchupView();
  const key = by === "date" ? selectedDate : gameId ? matchupViewKey(gameId, sample, stat) : "";
  const preview = gameId ? previews?.[gameId] : undefined;
  return <StandOutBody preview={preview} items={standOutsIn(lists, key)} dense={previews != null} />;
}

function StandOutBody({ preview, items, dense }: { preview: PreviewText | undefined; items: readonly StandOut[]; dense: boolean }) {
  return (
    <>
      {preview ? <StandOutOverview preview={preview} /> : null}
      <StandOutList items={items} dense={dense} visible={dense ? 2 : undefined} />
    </>
  );
}

function defaultKey({ dates, games, by }: StudioStandOutsProps): string {
  const date = defaultSlateDate(dates);
  if (by === "date") return date;
  const first = fallbackGameId({ dates, games, by });
  return matchupViewKey(first, STUDIO_MATCHUP_DEFAULTS.window, STUDIO_MATCHUP_DEFAULTS.stat);
}

function fallbackGameId({ dates, games }: Pick<StudioStandOutsProps, "dates" | "games" | "by">): string {
  const date = defaultSlateDate(dates);
  return [...games].filter((game) => game.date === date).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]?.id ?? "";
}
