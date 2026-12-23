"use client";

import { Suspense, useMemo } from "react";
import { usePropsParams } from "@/components/research/players/propsParams";
import { Skeleton } from "@/components/ui/Skeleton";
import { StandOutList } from "@/components/ui/StandOutList";
import type { StatId } from "@/data/types";
import { broadcastMarket } from "@/lib/research/broadcast/broadcastProps";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { STUDIO_PLAYER_SHOWS, playerMarketStandOuts } from "@/lib/research/standOuts/playerMarket";
import { playerViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import { nightIsCurrent, usePlayerNight } from "./playerNightStore";

interface PropsStandOutsProps {
  /** Keyed by `playerViewKey`, one list per posted market and sample. The first paint, before the night is published. */
  lists: Readonly<Record<string, readonly StandOut[]>>;
  /** The market the page charts when the URL names none or one he has not posted. */
  defaultStat: StatId;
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
  const fallback = playerViewKey(props.defaultStat, "l10");
  const first = props.lists[fallback]?.length ? props.lists[fallback] : props.board;
  return (
    <Suspense fallback={<StandOutList items={first ?? []} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl({ lists, defaultStat, board }: PropsStandOutsProps) {
  const { params, sample } = usePropsParams();
  const night = usePlayerNight((store) => store.night);
  const loaded = night !== null && nightIsCurrent(night, params.date) ? night : null;
  const playerId = params.player;
  const computed = useMemo(() => {
    if (!loaded || !playerId) return null;
    const research = loaded.research[playerId] ?? null;
    if (!research) return null;
    const ordered = orderProps(research.props, research.gameLog);
    const market = broadcastMarket(ordered, loaded.featured[playerId] ?? null, params.stat);
    if (!market) return [];
    return playerMarketStandOuts({ research, stat: market.stat, window: sample }, STUDIO_PLAYER_SHOWS);
  }, [loaded, playerId, params.stat, sample]);
  if (night !== null && !nightIsCurrent(night, params.date)) return <StandOutsLoading />;
  if (!playerId) return <StandOutList items={loaded?.board ?? board} />;
  if (loaded && playerId && loaded.research[playerId] == null && !loaded.settled.has(playerId)) return <StandOutsLoading />;
  if (loaded && playerId && loaded.research[playerId] == null) return <StandOutList items={[]} />;
  if (computed !== null) return <StandOutList items={computed} />;
  const shown = params.stat && lists[playerViewKey(params.stat, sample)] ? params.stat : defaultStat;
  return <StandOutList items={lists[playerViewKey(shown, sample)] ?? []} />;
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
