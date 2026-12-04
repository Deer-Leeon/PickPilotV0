"use client";

import { PreviewWordmark } from "@/components/preview/PreviewChrome";
import { HeaderCluster } from "@/components/shell/HeaderCluster";
import type { League } from "@/data/types";
import { routes } from "@/lib/routes";
import { BroadcastColorsSwitch } from "./BroadcastColorsSwitch";
import { useBroadcastPalette, withBroadcastPalette } from "./broadcastPalette";

/**
 * The top bar: wordmark and league, then Colors, Styles, and Stand Outs and the slip.
 * Where the reader is lives in each page's context bar below.
 */
export function BroadcastHeader({ league }: { league: League }) {
  const { palette } = useBroadcastPalette();
  return (
    <header className="relative z-50 flex h-14 shrink-0 flex-nowrap items-center gap-3 border-b border-border px-3 sm:px-4">
      <PreviewWordmark href={withBroadcastPalette(routes.broadcast(league.id), palette)} className="text-fg" />
      <span className="shrink-0 rounded-full bg-highlight px-2.5 py-1 text-label font-semibold text-highlight-fg">{league.name}</span>
      <HeaderCluster tone="broadcast" beforeStandOuts={<BroadcastColorsSwitch />} />
    </header>
  );
}
