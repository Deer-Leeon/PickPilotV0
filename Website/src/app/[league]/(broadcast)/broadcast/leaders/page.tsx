import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGameMatchup, getLeaders, getLeague, getPlayerResearch, getSlate, getSlateDates } from "@/data/repository";
import type { Game, PlayerResearch } from "@/data/types";
import { broadcastPropBoard, type BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { BroadcastPageSkeleton } from "@/features/broadcast/shell/BroadcastSkeletons";
import { BroadcastLeadersScreen } from "@/features/broadcast/leaders/BroadcastLeadersScreen";
import { defaultSlateDate } from "@/lib/slateDate";

export const metadata: Metadata = { title: "Leaders" };

type Props = PageProps<"/[league]/broadcast/leaders">;

export default function BroadcastLeadersPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<BroadcastPageSkeleton />}>
      <Board params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Board({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
  const [slate, rows] = await Promise.all([getSlate(league.id, date), getLeaders(league.id)]);
  const games = slate.map((game) => ({ id: game.id, label: `${game.away.team.abbr} @ ${game.home.team.abbr}` }));

  const edgeGames = query.view === "chart" ? await edgeBoard(league.id, slate) : null;

  return <BroadcastLeadersScreen league={league} dates={dates} date={date} today={today} night={slate} games={games} rows={rows} edgeGames={edgeGames} />;
}

/** The chart plots every featured prop against each player's log, so it needs everyone's research. */
async function edgeBoard(league: string, slate: readonly Game[]): Promise<BroadcastPropGame[]> {
  const matchups = await Promise.all(slate.map((game) => getGameMatchup(league, game.id)));
  const ids = matchups.flatMap((matchup) =>
    matchup ? [matchup.rosters.away, matchup.rosters.home].flatMap((roster) => [...roster.starters, ...roster.bench].flatMap((entry) => (entry ? [entry.player.id] : []))) : [],
  );
  const research = new Map<string, PlayerResearch>();
  for (const detail of await Promise.all(ids.map((id) => getPlayerResearch(league, id)))) {
    if (detail) research.set(detail.player.id, detail);
  }
  return broadcastPropBoard(slate, matchups, research);
}
