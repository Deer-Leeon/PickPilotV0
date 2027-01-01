"use client";

import { Suspense, useMemo } from "react";
import { usePropsParams } from "@/components/research/players/propsParams";
import { Skeleton } from "@/components/ui/Skeleton";
import { StandOutList } from "@/components/ui/StandOutList";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { addressedStandOuts } from "@/lib/research/standOuts/playerMarket";
import { nightIsCurrent, usePlayerNight } from "./playerNightStore";

interface PropsStandOutsProps {
  /** The findings for the market in the address. The first paint, before the night is published. */
  first: readonly StandOut[];
  /** The night's board, shown when the address names no player. */
  board: readonly StandOut[];
}

/**
 * Studio Players' Stand Outs for the market and sample in the URL, read
 * with the page's own hook, so the panel and the chart agree. With no player
 * in the address it shows the night's board. Once the page has published the
 * night, a new player is taken from that night.
 */
export function PropsStandOuts(props: PropsStandOutsProps) {
  const first = props.first.length > 0 ? props.first : props.board;
  return (
    <Suspense fallback={<StandOutList items={first} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl({ first, board }: PropsStandOutsProps) {
  const { params, sample } = usePropsParams();
  const night = usePlayerNight((store) => store.night);
  const loaded = night !== null && nightIsCurrent(night, params.date) ? night : null;
  const { player: playerId, stat, cat } = params;
  const computed = useMemo(() => {
    if (!loaded || !playerId) return null;
    const research = loaded.research[playerId] ?? null;
    if (!research) return null;
    return addressedStandOuts(research, { stat, cat, window: sample }, loaded.offered ?? [], loaded.featured[playerId] ?? null);
  }, [loaded, playerId, stat, cat, sample]);
  if (night !== null && !nightIsCurrent(night, params.date)) return <StandOutsLoading />;
  if (!playerId) return <StandOutList items={loaded?.board ?? board} />;
  if (loaded && playerId && loaded.research[playerId] == null && !loaded.settled.has(playerId)) return <StandOutsLoading />;
  if (loaded && playerId && loaded.research[playerId] == null) return <StandOutList items={[]} />;
  if (computed !== null) return <StandOutList items={computed} />;
  return <StandOutList items={first} />;
}

function StandOutsLoading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-2 p-4">
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
    </div>
  );
}
