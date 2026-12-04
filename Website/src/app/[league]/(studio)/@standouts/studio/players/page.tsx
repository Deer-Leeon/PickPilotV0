import { Suspense } from "react";
import { StandOutList, StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getPlayerResearch, getSlateDates, getSlatePlayers } from "@/data/repository";
import { StudioPlayerStandOuts } from "@/features/studio/players/StudioPlayerStandOuts";
import { SAMPLE_WINDOWS } from "@/lib/research/sample";
import { STUDIO_PLAYER_SHOWS, playerMarketStandOuts } from "@/lib/research/standOuts/playerMarket";
import { playerViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { orderProps, resolveStudioPlayers } from "@/lib/research/studio/studioPlayer";

type Props = PageProps<"/[league]/studio/players">;

/**
 * Side panel for Studio's Players page: what stands out about the player in
 * front, for every market he has posted and every window the chart offers.
 * The player is read from the URL the same way the page reads it; the market
 * and window are picked in the browser, as the page picks them.
 */
export default function StudioPlayersStandOutsSlot({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Player params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Player({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { league } = await params;
  const query = await searchParams;
  const [dates, slate] = await Promise.all([getSlateDates(league), getSlatePlayers(league)]);
  const { playerId } = resolveStudioPlayers(dates, slate, query);
  const research = playerId ? await getPlayerResearch(league, playerId) : null;
  const ordered = research ? orderProps(research.props, research.gameLog) : [];
  if (!research || ordered.length === 0) return <StandOutList items={[]} />;
  const lists = Object.fromEntries(
    ordered.flatMap(({ stat }) => SAMPLE_WINDOWS.map((window) => [playerViewKey(stat, window), playerMarketStandOuts({ research, stat, window }, STUDIO_PLAYER_SHOWS)])),
  );
  return <StudioPlayerStandOuts lists={lists} defaultStat={ordered[0]!.stat} />;
}
