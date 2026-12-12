import { getRealGames, getRealMatchupSources, getRealSlateDates } from "@/data/repository";
import { StudioStandOuts } from "@/features/studio/shell/StudioStandOuts";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { studioMatchupViews } from "@/lib/research/standOuts/studio/matchup";
import { matchupViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { studioLinks } from "@/lib/routes";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio/matchup">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** Side panel for Studio's Matchup page: one night, from the saved lineups. A line record needs a trend, so those stay out. */
export default async function StudioMatchupStandOutsSlot({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const dates = await getRealSlateDates(league, season);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : today;
  const selected = dates.some((entry) => entry.date === requested) ? requested : today;
  const games = (await getRealGames(league, season)).filter((game) => game.date === selected);
  const sources = await getRealMatchupSources(games);
  const lists = Object.fromEntries(
    games.flatMap((game, index) => {
      const rosters = sources[index]?.rosters;
      if (!rosters) return [];
      const view = studioMatchupViews({ game, rosters, lines: null, links: studioLinks(league, game.date === today ? undefined : game.date, season) });
      return MATCHUP_SAMPLES.flatMap((window) => EDGE_STATS.map((stat) => [matchupViewKey(game.id, window, stat), view(window, stat)]));
    }),
  );
  return <StudioStandOuts dates={dates} games={games} by="gameView" lists={lists} />;
}
