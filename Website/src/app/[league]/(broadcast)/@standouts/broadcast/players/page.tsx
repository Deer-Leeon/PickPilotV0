import { Suspense } from "react";
import { StandOutList, StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getGameMatchup, getPlayerResearch, getSlate, getSlateDates } from "@/data/repository";
import { PropsStandOuts } from "@/features/broadcast/players/PropsStandOuts";
import { broadcastMarket, featuredStat, resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { SAMPLE_WINDOWS } from "@/lib/research/sample";
import { BROADCAST_PLAYER_SHOWS, playerMarketStandOuts } from "@/lib/research/standOuts/playerMarket";
import { playerViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/broadcast/players">;

/**
 * Side panel for Broadcast's Players page: what stands out about the player
 * in front, for every market and sample the chart offers. The player is found
 * from the URL the way the page finds him; the market and sample are picked in
 * the browser, as the page picks them.
 */
export default function BroadcastPlayersStandOutsSlot({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Player params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Player({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { league } = await params;
  const query = await searchParams;
  const dates = await getSlateDates(league);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : defaultSlateDate(dates);
  const games = await getSlate(league, date);
  const matchups = await Promise.all(games.map((game) => getGameMatchup(league, game.id)));
  const { playerId } = resolveBroadcastPlayer(query, games, matchups);
  const research = playerId ? await getPlayerResearch(league, playerId) : null;
  const ordered = research ? orderProps(research.props, research.gameLog) : [];
  const fallback = broadcastMarket(ordered, featuredStat(matchups, playerId), null);
  if (!research || !fallback) return <StandOutList items={[]} />;
  const lists = Object.fromEntries(
    ordered.flatMap(({ stat }) => SAMPLE_WINDOWS.map((window) => [playerViewKey(stat, window), playerMarketStandOuts({ research, stat, window }, BROADCAST_PLAYER_SHOWS)])),
  );
  return <PropsStandOuts lists={lists} defaultStat={fallback.stat} />;
}
