import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  getLeague,
  getMockupCast,
  getMockupCbbBench,
  getMockupCbbCast,
  getMockupCbbRest,
  getMockupCbbLastFive,
  getMockupCbbLineups,
  getMockupCbbLive,
  getMockupCbbOdds,
  getMockupCbbSplits,
  getMockupCbbStandings,
  getMockupCbbTop25,
  getMockupCbbUsage,
  getMockupCbbWin,
  getMockupComparison,
  getMockupInjuries,
  getMockupLineups,
  getMockupRest,
  getMockupLastFive,
  getMockupLive,
  getMockupNights,
  getMockupOdds,
  getMockupStandings,
  getMockupWin,
} from "@/data/repository";
import { MockupsScreen } from "@/features/studio/mockups/MockupsScreen";
import { localWorkbench } from "@/lib/localWorkbench";

export const metadata: Metadata = { title: "Mockups", robots: { index: false, follow: false } };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/mockups">;

/** Widget drawings. Served only on the local workbench; every other host is not found. */
export default async function StudioMockupsPage({ params }: Props) {
  const [{ league: leagueId }, host] = await Promise.all([params, headers().then((value) => value.get("host"))]);
  if (!localWorkbench(host)) notFound();
  const [league, cast, rest, lines, lastFive, standings, odds, comparison, injuries, lineups, live, nights, college] = await Promise.all([
    getLeague(leagueId),
    getMockupCast(leagueId),
    getMockupRest(leagueId),
    getMockupWin(leagueId),
    getMockupLastFive(leagueId),
    getMockupStandings(leagueId),
    getMockupOdds(leagueId),
    getMockupComparison(leagueId),
    getMockupInjuries(leagueId),
    getMockupLineups(leagueId),
    getMockupLive(leagueId),
    getMockupNights(leagueId),
    Promise.all([
      getMockupCbbCast(leagueId),
      getMockupCbbRest(leagueId),
      getMockupCbbWin(leagueId),
      getMockupCbbLastFive(leagueId),
      getMockupCbbStandings(leagueId),
      getMockupCbbOdds(leagueId),
      getMockupCbbLive(leagueId),
      getMockupCbbBench(leagueId),
      getMockupCbbTop25(leagueId),
      getMockupCbbSplits(leagueId),
      getMockupCbbLineups(leagueId),
      getMockupCbbUsage(leagueId),
    ]),
  ]);
  if (!league) notFound();
  const [cbbCast, cbbRest, cbbLines, cbbLastFive, cbbStandings, cbbOdds, cbbLive, cbbBench, cbbTop25, cbbSplits, cbbStartingFive, cbbUsage] = college;
  return (
    <MockupsScreen
      cast={cast}
      rest={rest}
      lines={lines}
      lastFive={lastFive}
      standings={standings}
      odds={odds}
      comparison={comparison}
      injuries={injuries}
      lineups={lineups}
      live={live}
      nights={nights}
      league={league.id}
      college={{
        cast: cbbCast,
        rest: cbbRest,
        lines: cbbLines,
        lastFive: cbbLastFive,
        standings: cbbStandings,
        odds: cbbOdds,
        live: cbbLive,
        bench: cbbBench,
        top25: cbbTop25,
        splits: cbbSplits,
        startingFive: cbbStartingFive,
        usage: cbbUsage,
      }}
      seasonLabel={league.seasonLabel}
      seasonShortLabel={league.seasonShortLabel}
    />
  );
}
