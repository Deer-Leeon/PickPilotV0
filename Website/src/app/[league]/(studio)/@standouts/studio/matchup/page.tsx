import type { Game } from "@/data/types";
import { getCbbPolls, getRealGames, getRealMatchupSources, getRealSlateDates, getStandingConferences } from "@/data/repository";
import { StudioStandOuts } from "@/features/studio/shell/StudioStandOuts";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { collegeMatchupStandOuts } from "@/lib/research/standOuts/collegeMatchup";
import { packStandOuts } from "@/lib/research/standOuts/packStandOuts";
import { studioMatchupViews } from "@/lib/research/standOuts/studio/matchup";
import { matchupViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { collegeClubFinals, collegeRankBefore, collegeTop25Club } from "@/lib/research/studio/collegeClub";
import { lastFiveMatchup } from "@/lib/research/studio/mockupLastFive";
import { conferencesFromGames, standingsBeforeMatchup } from "@/lib/research/studio/mockupStandings";
import type { Top25Poll } from "@/lib/research/studio/mockupTop25";
import { gameWinPredictor } from "@/lib/research/studio/mockupWin";
import { matchupPreview } from "@/lib/research/studio/preview";
import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { restMatchup } from "@/lib/research/studio/teamRest";
import { studioLinks } from "@/lib/routes";
import { seasonFromQuery, seasonOfDate } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio/matchup">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

function collegeMatchupLists(games: readonly Game[], schedule: readonly Game[], polls: readonly Top25Poll[]) {
  return Object.fromEntries(
    games.flatMap((game) => {
      const items = collegeMatchupStandOuts({
        game,
        rest: restMatchup(game, schedule),
        top25: {
          away: collegeTop25Club(game.away.team, collegeClubFinals(game.away.team, schedule, game), polls, game.startsAt, collegeRankBefore(game.away.team, polls, game.startsAt)),
          home: collegeTop25Club(game.home.team, collegeClubFinals(game.home.team, schedule, game), polls, game.startsAt, collegeRankBefore(game.home.team, polls, game.startsAt)),
        },
      });
      return MATCHUP_SAMPLES.flatMap((window) => EDGE_STATS.map((stat) => [matchupViewKey(game.id, window, stat), items]));
    }),
  );
}

/** Side panel for Studio's Matchup page: the game's overview, then one night of stand-outs from the saved lineups. A line record needs a trend, so those stay out. */
export default async function StudioMatchupStandOutsSlot({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const [dates, allGames, nbaConferences] = await Promise.all([
    getRealSlateDates(league, season),
    getRealGames(league, season),
    getStandingConferences(league),
  ]);
  const conferences = league === "cbb" ? conferencesFromGames(allGames) : nbaConferences;
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : today;
  const selected = dates.some((entry) => entry.date === requested) ? requested : today;
  const games = allGames.filter((game) => game.date === selected);
  const sources = league === "cbb" ? [] : await getRealMatchupSources(games);
  const polls = league === "cbb" ? await getCbbPolls() : [];
  const lists = packStandOuts(
    league === "cbb"
      ? collegeMatchupLists(games, allGames, polls)
      : Object.fromEntries(
          games.flatMap((game, index) => {
            const rosters = sources[index]?.rosters;
            if (!rosters) return [];
            const view = studioMatchupViews({ game, rosters, lines: null, links: studioLinks(league, game.date === today ? undefined : game.date, game.date) });
            return MATCHUP_SAMPLES.flatMap((window) => EDGE_STATS.map((stat) => [matchupViewKey(game.id, window, stat), view(window, stat)]));
          }),
        ),
  );
  const previews = Object.fromEntries(
    games.map((game, index) => {
      const source = sources[index];
      const win = gameWinPredictor(game);
      return [
        game.id,
        matchupPreview({
          away: game.away.team,
          home: game.home.team,
          standings: standingsBeforeMatchup(game, allGames, conferences),
          lastFive: lastFiveMatchup(game, allGames),
          rest: restMatchup(game, allGames),
          injuries:
            game.status === "scheduled" && source?.injuriesSaved
              ? { away: source.rosters.away.injuries, home: source.rosters.home.injuries, season: seasonOfDate(game.date) }
              : null,
          win: win ? { away: win.away.percent, home: win.home.percent } : null,
          school: league === "cbb",
          neutral: game.neutral === true,
        }),
      ];
    }),
  );
  return <StudioStandOuts dates={dates} games={games.map(({ id, date, startsAt }) => ({ id, date, startsAt }))} by="gameView" lists={lists} previews={previews} />;
}
