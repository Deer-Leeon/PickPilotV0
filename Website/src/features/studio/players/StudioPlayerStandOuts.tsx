"use client";

import { Suspense } from "react";
import type { StatId } from "@/data/types";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { playerViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { STUDIO_PLAYER_DEFAULTS } from "@/lib/routes";
import { StandOutList } from "@/components/ui/StandOutList";
import { useStudioPlayerView } from "../studioParams";

interface StudioPlayerStandOutsProps {
  /** Keyed by `playerViewKey`, one list per posted market and window. */
  lists: Readonly<Record<string, readonly StandOut[]>>;
  /** The player's best market, which the page charts when the URL names none or one he has not posted. */
  defaultStat: StatId;
}

/**
 * Studio Players' Stand Outs for the market and window in the URL, read with
 * the hook the page uses, so the panel and the chart always agree. Until the
 * URL is read it shows the best market over the default window.
 */
export function StudioPlayerStandOuts(props: StudioPlayerStandOutsProps) {
  const fallback = playerViewKey(props.defaultStat, STUDIO_PLAYER_DEFAULTS.window);
  return (
    <Suspense fallback={<StandOutList key={fallback} items={props.lists[fallback] ?? []} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl({ lists, defaultStat }: StudioPlayerStandOutsProps) {
  const { stat, window } = useStudioPlayerView();
  const shown = stat && lists[playerViewKey(stat, window)] ? stat : defaultStat;
  const key = playerViewKey(shown, window);
  return <StandOutList key={key} items={lists[key] ?? []} />;
}
