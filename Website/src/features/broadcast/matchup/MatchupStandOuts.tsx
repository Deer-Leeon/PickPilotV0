"use client";

import { Suspense } from "react";
import { parseAsString, useQueryState } from "nuqs";
import { StandOutList } from "@/components/ui/StandOutList";
import type { Game, SlateDate } from "@/data/types";
import { locateBroadcastGame } from "@/lib/research/broadcast/broadcast";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { defaultSlateDate } from "@/lib/slateDate";

interface MatchupStandOutsProps {
  dates: readonly SlateDate[];
  /** Every date's games, to find the game in the URL the way the page does. */
  games: readonly Game[];
  /** One list per game, worked out on the server. */
  lists: Readonly<Record<string, readonly StandOut[]>>;
}

/** Broadcast Matchup's Stand Outs for the game in `?game`. Until the URL is read it shows tonight's first game. */
export function MatchupStandOuts(props: MatchupStandOutsProps) {
  const fallback = shownGame(props, null);
  return (
    <Suspense fallback={<StandOutList key={fallback} items={props.lists[fallback] ?? []} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl(props: MatchupStandOutsProps) {
  const [gameId] = useQueryState("game", parseAsString);
  const shown = shownGame(props, gameId);
  return <StandOutList key={shown} items={props.lists[shown] ?? []} />;
}

function shownGame({ dates, games }: MatchupStandOutsProps, gameId: string | null): string {
  const slates = Object.fromEntries(dates.map(({ date }) => [date, games.filter((game) => game.date === date)]));
  return locateBroadcastGame(slates, gameId, defaultSlateDate(dates))?.game.id ?? "";
}
