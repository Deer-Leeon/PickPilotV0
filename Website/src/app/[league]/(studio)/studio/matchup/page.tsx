import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getBenchDepth, getLeague, getRealMatchupSources, getRealSlateDates, getRealTeamProfiles, getRealGames, getStandingConferences } from "@/data/repository";
import { StudioMatchupScreen } from "@/features/studio/matchup/StudioMatchupScreen";
import { bundlesFor } from "@/features/studio/matchup/studioDuel";
import { matchupForm } from "@/lib/research/studio/matchupForm";
import { conferencesFromGames } from "@/lib/research/studio/mockupStandings";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

export const metadata: Metadata = { title: "Matchup" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/matchup">;

export default async function StudioMatchupPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  if (query.lineup === "court") {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (key === "lineup" || typeof value !== "string") continue;
      next.set(key, value);
    }
    next.set("section", "court");
    redirect(`/${leagueId}/studio/matchup?${next.toString()}`);
  }
  const season = seasonFromQuery(query.season);
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [dates, games, nbaConferences] = await Promise.all([
    getRealSlateDates(league.id, season),
    getRealGames(league.id, season),
    getStandingConferences(league.id),
  ]);
  const conferences = league.id === "cbb" ? conferencesFromGames(games) : nbaConferences;
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : today;
  const selected = dates.some((entry) => entry.date === requested) ? requested : today;
  // One night at a time. Sending every saved lineup made this page about 25MB and blocked the server.
  const night = games.filter((game) => game.date === selected);
  const [profiles, sources, depth] = await Promise.all([getRealTeamProfiles(league.id), getRealMatchupSources(night), getBenchDepth(league.id, night)]);
  const bundles = bundlesFor(night, sources).map((bundle, index) => {
    const game = night.find((entry) => entry.id === bundle.gameId);
    const away = game ? profiles.get(game.away.team.abbr) : undefined;
    const home = game ? profiles.get(game.home.team.abbr) : undefined;
    const withDepth = { ...bundle, depth: depth[index] ?? null };
    return away && home ? { ...withDepth, awayTeam: { profile: away }, homeTeam: { profile: home } } : withDepth;
  });

  const forms = Object.fromEntries(night.map((game) => [game.id, matchupForm(game, games, conferences)]));
  return <StudioMatchupScreen league={league} dates={dates} games={night} bundles={bundles} forms={forms} />;
}
