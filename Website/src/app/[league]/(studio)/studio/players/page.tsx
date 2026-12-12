import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Game, GameMatchup, PlayerResearch } from "@/data/types";
import { getLeague, getRealPlayerResearch, getRealPropMatchups, getRealSlate, getRealSlateDates } from "@/data/repository";
import { StudioPlayersScreen } from "@/features/studio/players/StudioPlayersScreen";
import { broadcastPropBoard, resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

export const metadata: Metadata = { title: "Players" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/players">;

export default async function StudioPlayersPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const season = seasonFromQuery(query.season);
  const dates = await getRealSlateDates(league.id, season);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
  const games = await getRealSlate(league.id, date, season);
  const matchups = await getRealPropMatchups(league.id, games);
  const { playerId, partnerId } = resolveBroadcastPlayer(query, games, matchups);
  const research = new Map<string, PlayerResearch>();
  for (const id of [playerId, partnerId]) {
    const game = gameOf(games, matchups, id);
    if (!id || !game) continue;
    const detail = await getRealPlayerResearch(league.id, id, game);
    if (detail) research.set(detail.player.id, detail);
  }

  return (
    <StudioPlayersScreen
      league={league}
      dates={dates}
      date={date}
      today={today}
      night={games}
      games={broadcastPropBoard(games, matchups, research)}
      research={(playerId && research.get(playerId)) || null}
      researchFor={playerId}
      partnerFor={partnerId}
    />
  );
}

function gameOf(games: readonly Game[], matchups: readonly (GameMatchup | null)[], playerId: string | null): Game | null {
  if (!playerId) return null;
  const index = matchups.findIndex((matchup) => {
    if (!matchup) return false;
    return [matchup.rosters.away, matchup.rosters.home].some((roster) =>
      [...roster.starters, ...roster.bench].some((entry) => entry.player.id === playerId),
    );
  });
  return games[index] ?? null;
}
