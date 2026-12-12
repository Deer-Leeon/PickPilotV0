import { StandOutList } from "@/components/ui/StandOutList";
import { getCachedPlayerNight, getRealSlateDates } from "@/data/repository";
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
 * The first paint uses this list. A later player is read from the night the page already holds.
 */
export default async function StudioPlayersStandOutsSlot({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const dates = await getRealSlateDates(league, season);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : defaultSlateDate(dates);
  const night = await getCachedPlayerNight(season, date);
  const { playerId } = resolveBroadcastPlayer(query, night.games, night.matchups);
  const research = night.research.find((item) => item.player.id === playerId) ?? null;
  const ordered = research ? orderProps(research.props, research.gameLog) : [];
  const fallback = broadcastMarket(ordered, featuredStat(night.matchups, playerId), null);
  if (!research) {
    return (
      <StandOutList
        items={[]}
        words={{
          good: { label: "Positives", empty: "No positives stand out here." },
          bad: { label: "Concerns", empty: "No concerns stand out here." },
          none: "Nothing is posted for this night yet.",
        }}
      />
    );
  }
  if (!fallback) return <StandOutList items={[]} />;
  const lists = Object.fromEntries(
    ordered.flatMap(({ stat }) => PROP_WINDOWS.map((window) => [playerViewKey(stat, window), playerMarketStandOuts({ research, stat, window }, STUDIO_PLAYER_SHOWS)])),
  );
  return <PropsStandOuts lists={lists} defaultStat={fallback.stat} />;
}
