import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { InjuryReportEntry, RotationPlayer } from "@/data/types";
import { getGameLines, getGameMatchup, getLeague, getSlate, getSlateDates } from "@/data/repository";
import { noteNamesPlayer } from "@/lib/research/studio/boostMatch";
import { StudioPageSkeleton } from "@/features/studio/shell/StudioSkeletons";
import { StudioMatchupScreen } from "@/features/studio/matchup/StudioMatchupScreen";
import type { StudioDuelist, StudioMatchupBundle } from "@/features/studio/matchup/studioDuel";

export const metadata: Metadata = { title: "Matchup" };

type Props = PageProps<"/[league]/studio/matchup">;

export default function StudioMatchupPage({ params }: Props) {
  return (
    <Suspense fallback={<StudioPageSkeleton />}>
      <Load params={params} />
    </Suspense>
  );
}

async function Load({ params }: Pick<Props, "params">) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const slates = await Promise.all(dates.map(async (entry) => [entry.date, await getSlate(league.id, entry.date)] as const));
  const games = slates.flatMap(([, slate]) => slate);
  const matchups = await Promise.all(games.map(async (game) => [game.id, await getGameMatchup(league.id, game.id)] as const));
  const lines = await Promise.all(games.map(async (game) => [game.id, await getGameLines(league.id, game.id)] as const));
  const lineByGame = new Map(lines);
  const boostFor = (name: string, injuries: readonly InjuryReportEntry[]) =>
    injuries.find((entry) => entry.impactNote && noteNamesPlayer(entry.impactNote, name))?.impactNote ?? null;
  const bundles: StudioMatchupBundle[] = matchups.flatMap(([gameId, matchup]) => {
    if (!matchup) return [];
    const injuries = [...matchup.rosters.away.injuries, ...matchup.rosters.home.injuries];
    const mark = (entry: RotationPlayer): StudioDuelist => ({ player: entry, boost: boostFor(entry.player.name, injuries) });
    const linesForGame = lineByGame.get(gameId);
    return [{
      gameId,
      awayInjuries: matchup.rosters.away.injuries,
      homeInjuries: matchup.rosters.home.injuries,
      awayStarters: matchup.rosters.away.starters.map(mark),
      homeStarters: matchup.rosters.home.starters.map(mark),
      awayBench: matchup.rosters.away.bench.map(mark),
      homeBench: matchup.rosters.home.bench.map(mark),
      awayTeam: { profile: matchup.comparison.away },
      homeTeam: { profile: matchup.comparison.home },
      spread: linesForGame?.spread ?? [],
      total: linesForGame?.total ?? [],
      derivatives: linesForGame?.derivatives ?? [],
    }];
  });

  return <StudioMatchupScreen league={league} dates={dates} games={games} bundles={bundles} />;
}
