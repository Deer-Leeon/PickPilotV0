import { StandOutList } from "@/components/ui/StandOutList";
import { getGameMatchup, getPlayerResearch, getSlate, getSlateDates } from "@/data/repository";
import { PropsStandOuts } from "@/features/broadcast/players/PropsStandOuts";
import { broadcastMarket, featuredStat, resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { SAMPLE_WINDOWS } from "@/lib/research/sample";
import { BROADCAST_PLAYER_SHOWS, playerMarketStandOuts } from "@/lib/research/standOuts/playerMarket";
import { playerViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio/players">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/**
 * Side panel for Studio's Players page. The list names only what this page
 * draws: the chart, and the zones under it.
 */
export default async function StudioPlayersStandOutsSlot({ params, searchParams }: Props) {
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
