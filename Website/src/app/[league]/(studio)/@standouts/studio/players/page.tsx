import { StandOutList } from "@/components/ui/StandOutList";
import { getPlayerNightView, getPlayersSlate } from "@/data/repository";
import { CollegePlayersStandOuts } from "@/features/studio/players/CollegePlayersStandOuts";
import { loadCollegePlayers } from "@/features/studio/players/loadCollegePlayers";
import { PropsStandOuts } from "@/features/studio/players/PropsStandOuts";
import { broadcastMarket, featuredStat, resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { PROP_WINDOWS } from "@/lib/research/propWindows";
import { unpackBoardRows } from "@/lib/research/broadcast/boardRowPack";
import { playerBoardStandOuts } from "@/lib/research/standOuts/playerBoard";
import { STUDIO_PLAYER_SHOWS, playerMarketStandOuts } from "@/lib/research/standOuts/playerMarket";
import { playerViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import { studioLinks } from "@/lib/routes";
import { seasonFromQuery } from "@/lib/season";

type Props = PageProps<"/[league]/studio/players">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/**
 * Side panel for Studio's Players page. With no player in the address it names
 * the night's board. With a player, it names only the chart and the zones.
 * The first paint uses this list. A later player is read from the night the page already holds.
 * College names the opened player's last-five scoring against his season.
 */
export default async function StudioPlayersStandOutsSlot({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  if (league === "cbb") {
    const data = await loadCollegePlayers(league, query);
    if (!data) return <StandOutList items={[]} />;
    return <CollegePlayersStandOuts player={data.player} log={data.log} research={data.research} />;
  }
  const season = seasonFromQuery(query.season);
  const { date, today } = await getPlayersSlate(league, query, season);
  const named = typeof query.player === "string" ? query.player : null;
  const night = await getPlayerNightView(league, date, named);
  const researchById = new Map(night.research.map((item) => [item.player.id, item]));
  const board = playerBoardStandOuts(unpackBoardRows(night.rows), studioLinks(league, date === today ? undefined : date));
  if (!named) return <PropsStandOuts board={board} lists={{}} defaultStat="PTS" />;
  const { playerId } = resolveBroadcastPlayer(query, night.games, night.matchups);
  const research = researchById.get(playerId ?? "") ?? null;
  const ordered = research ? orderProps(research.props, research.gameLog) : [];
  const fallback = broadcastMarket(ordered, featuredStat(night.matchups, playerId), null);
  if (!research || !fallback) return <PropsStandOuts board={board} lists={{}} defaultStat="PTS" />;
  const lists = Object.fromEntries(
    ordered.flatMap(({ stat }) => PROP_WINDOWS.map((window) => [playerViewKey(stat, window), playerMarketStandOuts({ research, stat, window }, STUDIO_PLAYER_SHOWS)])),
  );
  return <PropsStandOuts board={board} lists={lists} defaultStat={fallback.stat} />;
}
