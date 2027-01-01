import { StandOutList } from "@/components/ui/StandOutList";
import { getPlayerNightView, getPlayersSlate } from "@/data/repository";
import { CollegePlayersStandOuts } from "@/features/studio/players/CollegePlayersStandOuts";
import { loadCollegePlayers } from "@/features/studio/players/loadCollegePlayers";
import { PropsStandOuts } from "@/features/studio/players/PropsStandOuts";
import { featuredStat, resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { columnStats } from "@/lib/research/broadcast/playersColumn";
import { readNightRows } from "@/lib/research/broadcast/playerNightView";
import { filteredBoardStandOuts } from "@/lib/research/standOuts/playerBoard";
import { addressedStandOuts } from "@/lib/research/standOuts/playerMarket";
import { studioLinks } from "@/lib/routes";
import { seasonFromQuery } from "@/lib/season";

type Props = PageProps<"/[league]/studio/players">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/**
 * Side panel for Studio's Players page. With no player in the address it names
 * the props the board's games, stats and sample leave. With a player, it names only the chart and the zones.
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
  const rows = readNightRows(night);
  const board = filteredBoardStandOuts(rows, query, studioLinks(league, date === today ? undefined : date));
  if (!named) return <PropsStandOuts board={board} first={[]} />;
  const { playerId } = resolveBroadcastPlayer(query, night.games, night.matchups);
  const research = researchById.get(playerId ?? "") ?? null;
  const first = research ? addressedStandOuts(research, query, columnStats(rows), featuredStat(night.matchups, playerId)) : [];
  return <PropsStandOuts board={board} first={first} />;
}
