import { StandOutList } from "@/components/ui/StandOutList";
import { getRealPlayerResearch, getRealPropMatchups, getRealSlate, getRealSlateDates } from "@/data/repository";
import { PropsStandOuts } from "@/features/studio/players/PropsStandOuts";
import { broadcastMarket, featuredStat, resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { PROP_WINDOWS } from "@/lib/research/propWindows";
import { STUDIO_PLAYER_SHOWS, playerMarketStandOuts } from "@/lib/research/standOuts/playerMarket";
import { playerViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio/players">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/**
 * Side panel for Studio's Players page. The list names only what this page
 * draws: the chart, and the zones under it. A finding that needs a grade is left out.
 */
export default async function StudioPlayersStandOutsSlot({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const dates = await getRealSlateDates(league, season);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : defaultSlateDate(dates);
  const games = await getRealSlate(league, date, season);
  const matchups = await getRealPropMatchups(league, games);
  const { playerId } = resolveBroadcastPlayer(query, games, matchups);
  const index = matchups.findIndex((matchup) => {
    if (!matchup || !playerId) return false;
    return [matchup.rosters.away, matchup.rosters.home].some((roster) =>
      [...roster.starters, ...roster.bench].some((entry) => entry.player.id === playerId),
    );
  });
  const game = games[index];
  const research = playerId && game ? await getRealPlayerResearch(league, playerId, game) : null;
  const ordered = research ? orderProps(research.props, research.gameLog) : [];
  const fallback = broadcastMarket(ordered, featuredStat(matchups, playerId), null);
  if (!research || !fallback) return <StandOutList items={[]} />;
  const lists = Object.fromEntries(
    ordered.flatMap(({ stat }) => PROP_WINDOWS.map((window) => [playerViewKey(stat, window), playerMarketStandOuts({ research, stat, window }, STUDIO_PLAYER_SHOWS)])),
  );
  return <PropsStandOuts lists={lists} defaultStat={fallback.stat} />;
}
