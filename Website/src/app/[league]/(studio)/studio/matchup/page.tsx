import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLeague, getRealGames, getRealMatchupSources, getRealSlateDates, getRealTeamProfiles } from "@/data/repository";
import { StudioMatchupScreen } from "@/features/studio/matchup/StudioMatchupScreen";
import { bundlesFor } from "@/features/studio/matchup/studioDuel";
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
  const [dates, games] = await Promise.all([getRealSlateDates(league.id, season), getRealGames(league.id, season)]);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : today;
  const selected = dates.some((entry) => entry.date === requested) ? requested : today;
  // One night at a time. Sending every saved lineup made this page about 25MB and blocked the server.
  const night = games.filter((game) => game.date === selected);
  const profiles = await getRealTeamProfiles(league.id, season);
  const bundles = bundlesFor(night, await getRealMatchupSources(night)).map((bundle) => {
    const game = night.find((entry) => entry.id === bundle.gameId);
    const away = game ? profiles.get(game.away.team.abbr) : undefined;
    const home = game ? profiles.get(game.home.team.abbr) : undefined;
    return away && home ? { ...bundle, awayTeam: { profile: away }, homeTeam: { profile: home } } : bundle;
  });

  return <StudioMatchupScreen league={league} dates={dates} games={games} bundles={bundles} />;
}
