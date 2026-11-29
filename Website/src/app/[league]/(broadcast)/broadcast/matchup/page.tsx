import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { GameLines, GameMatchup } from "@/data/types";
import { getGameLines, getGameMatchup, getLeague, getSlate, getSlateDates } from "@/data/repository";
import { BroadcastEnter, BroadcastRouteHold } from "@/features/games-broadcast/BroadcastEnter";
import { MatchupFallback, MatchupScreen } from "@/features/games-broadcast/MatchupScreen";

export const metadata: Metadata = { title: "Matchup" };

type Props = PageProps<"/[league]/broadcast/matchup">;

export default function BroadcastMatchupPage({ params }: Props) {
  return (
    <Suspense fallback={<BroadcastRouteHold />}>
      <BroadcastEnter>
        <Matchup params={params} />
      </BroadcastEnter>
    </Suspense>
  );
}

async function Matchup({ params }: Pick<Props, "params">) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const entries = await Promise.all(dates.map(async (entry) => [entry.date, await getSlate(league.id, entry.date)] as const));
  const slates = Object.fromEntries(entries);
  const games = Object.values(slates).flat();
  const matchupEntries = await Promise.all(games.map(async (game) => [game.id, await getGameMatchup(league.id, game.id)] as const));
  const matchups: Record<string, GameMatchup> = {};
  for (const [id, matchup] of matchupEntries) {
    if (matchup) matchups[id] = matchup;
  }
  const lineEntries = await Promise.all(games.map(async (game) => [game.id, await getGameLines(league.id, game.id)] as const));
  const lines: Record<string, GameLines> = {};
  for (const [id, board] of lineEntries) {
    if (board) lines[id] = board;
  }

  return (
    <Suspense fallback={<MatchupFallback league={league} dates={dates} slates={slates} matchups={matchups} lines={lines} />}>
      <MatchupScreen league={league} dates={dates} slates={slates} matchups={matchups} lines={lines} />
    </Suspense>
  );
}
