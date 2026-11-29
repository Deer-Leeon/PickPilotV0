import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGameMatchup, getLeague, getPlayerResearch, getSlate, getSlateDates } from "@/data/repository";
import { StudioHold } from "@/features/studio-games/StudioShell";
import { StudioPlayersScreen } from "@/features/studio-games/StudioPlayersScreen";
import { filterRoster, resolvePlayer, type StudioRosterPlayer } from "@/features/studio-games/studioPlayer";

export const metadata: Metadata = { title: "Props Studio" };

type Props = PageProps<"/[league]/studio/players">;

export default function StudioPlayersPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<StudioHold />}>
      <Load params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Load({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const requestedDate = typeof query.date === "string" ? query.date : undefined;
  const today = dates.find((entry) => entry.isToday)?.date ?? dates[0]?.date ?? "";
  const selectedDate = requestedDate && dates.some((entry) => entry.date === requestedDate) ? requestedDate : today;
  const slate = await getSlate(league.id, selectedDate);
  const loaded = await Promise.all(slate.map(async (game) => ({ game, matchup: await getGameMatchup(league.id, game.id) })));
  const boards = loaded.flatMap(({ game, matchup }) => (matchup ? [{ game, rosters: matchup.rosters }] : []));
  const roster: StudioRosterPlayer[] = loaded.flatMap(({ game, matchup }) => {
    if (!matchup) return [];
    return [matchup.rosters.away, matchup.rosters.home].flatMap((side) =>
      [...side.starters, ...side.bench].map((entry) => ({
        id: entry.player.id,
        name: entry.player.name,
        position: entry.player.position,
        teamAbbr: side.team.abbr,
        headshotKey: entry.player.headshotKey,
        gameId: game.id,
        grade: entry.featuredProp?.grade ?? null,
        hits: entry.featuredHits?.hits ?? null,
        sample: entry.featuredHits?.total ?? null,
      })),
    );
  });
  const requestedGame = typeof query.game === "string" && slate.some((game) => game.id === query.game) ? query.game : null;
  const requestedPlayer = typeof query.player === "string" ? query.player : null;
  const playerId = resolvePlayer(filterRoster(roster, requestedGame), requestedPlayer);
  const research = playerId ? await getPlayerResearch(league.id, playerId) : null;
  return <StudioPlayersScreen league={league} dates={dates} games={slate} roster={roster} boards={boards} research={research} />;
}
