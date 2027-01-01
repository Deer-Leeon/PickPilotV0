import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  getBenchDepth,
  getClubShare,
  getCbbClubBoxes,
  getCbbClubTotals,
  getCbbGameTape,
  getCbbPolls,
  getLeague,
  getNbaGameTape,
  getRealMatchupSources,
  getRealSlateDates,
  getRealTeamProfiles,
  getRealGames,
  getStandingConferences,
} from "@/data/repository";
import { StudioMatchupScreen } from "@/features/studio/matchup/StudioMatchupScreen";
import { bundlesFor, nbaGameLiveLineup } from "@/features/studio/matchup/studioDuel";
import { collegeMatchupResearch, type CollegeMatchupBox, type CollegeMatchupTape } from "@/lib/research/studio/collegeMatchup";
import { matchupForm } from "@/lib/research/studio/matchupForm";
import { conferencesFromGames } from "@/lib/research/studio/mockupStandings";
import { nbaGameLive } from "@/lib/research/studio/nbaGameLive";
import { matchupHasGame } from "@/lib/routes";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";
import type { Game } from "@/data/types";

export const metadata: Metadata = { title: "Matchup" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/matchup">;

function latestFinalBefore(teamId: string, schedule: readonly Game[], before: Game): Game | null {
  const finals = schedule.filter(
    (game) =>
      game.status === "final" &&
      typeof game.away.score === "number" &&
      typeof game.home.score === "number" &&
      game.away.score !== game.home.score &&
      (game.date < before.date || (game.date === before.date && game.startsAt < before.startsAt)) &&
      (game.away.team.id === teamId || game.home.team.id === teamId),
  );
  return [...finals].sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt)).at(-1) ?? null;
}

async function tapeOf(game: Game | null): Promise<CollegeMatchupTape | null> {
  if (!game || game.status !== "final") return null;
  return getCbbGameTape(game.date, game.id);
}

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
  const requestedGame = typeof query.game === "string" ? query.game : null;
  const opened = night.find((game) => game.id === requestedGame) ?? night[0];
  // The screen draws only the opened game. Changing the game asks for the page again.
  const openedNight = opened ? [opened] : [];

  if (league.id === "cbb") {
    const bundles = bundlesFor(openedNight, []);
    const forms = opened ? { [opened.id]: matchupForm(opened, games, conferences) } : {};
    let college = null;
    if (opened) {
      const awayLatest = latestFinalBefore(opened.away.team.id, games, opened);
      const homeLatest = latestFinalBefore(opened.home.team.id, games, opened);
      const [awayFile, homeFile, tape, awayTape, homeTape, polls, clubTotals] = await Promise.all([
        getCbbClubBoxes(opened.away.team.id),
        getCbbClubBoxes(opened.home.team.id),
        tapeOf(opened.status === "final" ? opened : null),
        tapeOf(awayLatest),
        tapeOf(homeLatest),
        getCbbPolls(),
        getCbbClubTotals(),
      ]);
      college = collegeMatchupResearch({
        game: opened,
        schedule: games,
        awayLogs: (awayFile?.logs as CollegeMatchupBox[] | undefined) ?? null,
        homeLogs: (homeFile?.logs as CollegeMatchupBox[] | undefined) ?? null,
        tape,
        awayTape,
        homeTape,
        polls,
        clubTotals,
      });
    }
    return <StudioMatchupScreen league={league} dates={dates} games={night} bundles={bundles} forms={forms} college={college} />;
  }

  const [profiles, sources, depth, share] = await Promise.all([
    getRealTeamProfiles(league.id),
    getRealMatchupSources(openedNight),
    getBenchDepth(league.id, openedNight),
    getClubShare(league.id, openedNight),
  ]);
  const bundles = bundlesFor(openedNight, sources).map((bundle, index) => {
    const game = openedNight.find((entry) => entry.id === bundle.gameId);
    const away = game ? profiles.get(game.away.team.abbr) : undefined;
    const home = game ? profiles.get(game.home.team.abbr) : undefined;
    const withDepth = { ...bundle, depth: depth[index] ?? null, share: share[index] ?? null };
    return away && home ? { ...withDepth, awayTeam: { profile: away }, homeTeam: { profile: home } } : withDepth;
  });

  const forms = opened ? { [opened.id]: matchupForm(opened, games, conferences) } : {};
  let live = null;
  if (opened && matchupHasGame("nba", opened.status)) {
    const tape = await getNbaGameTape(opened.date, opened.id);
    const bundle = bundles.find((entry) => entry.gameId === opened.id && entry.date === opened.date);
    live = nbaGameLive(opened, tape?.plays ?? null, bundle ? nbaGameLiveLineup(bundle) : null);
  }
  return <StudioMatchupScreen league={league} dates={dates} games={night} bundles={bundles} forms={forms} live={live} />;
}
