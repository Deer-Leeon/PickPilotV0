"use client";

import { useMemo, useRef } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, SlateDate } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import { LAST_EIGHT_GAMES, lastFiveMatchup } from "@/lib/research/studio/mockupLastFive";
import { oddsLastEightDaysMatchup } from "@/lib/research/studio/oddsLastEightDays";
import { nightGames } from "@/lib/research/studio/mockupNight";
import { standingsBeforeMatchup } from "@/lib/research/studio/mockupStandings";
import { restMatchup } from "@/lib/research/studio/teamRest";
import { routes } from "@/lib/routes";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { useStampStudio, useStudioMatchup, useStudioMatchupSection, useStudioMatchupView } from "../studioParams";
import { TeamSelector } from "../shared/teams/TeamSelector";
import { StudioMatchupBar } from "./StudioMatchupBar";
import { StudioMatchupBench } from "./StudioMatchupBench";
import { StudioMatchupCourt } from "./StudioMatchupCourt";
import { MatchupCrumbLabel, StudioMatchupTop } from "./StudioMatchupTop";
import { StudioMatchupInjuries } from "./StudioMatchupInjuries";
import { StudioMatchupLineups } from "./StudioMatchupLineups";
import { StudioMatchupOdds } from "./StudioMatchupOdds";
import { StudioMatchupPlayers } from "./StudioMatchupPlayers";
import { StudioMatchupShare } from "./StudioMatchupShare";
import type { StudioMatchupBundle } from "./studioDuel";

/**
 * The game in the URL on one page: each section is its own card, under a
 * header that stays on screen. The night's games sit above the date and
 * matchup row, then the section tabs. On a phone the crumb row and those
 * games fold away on a scroll down, leaving the section tabs.
 */
export function StudioMatchupScreen({
  league,
  dates,
  games,
  bundles,
  conferences,
}: {
  league: League;
  dates: readonly SlateDate[];
  games: readonly Game[];
  bundles: readonly StudioMatchupBundle[];
  conferences: Readonly<Record<string, "East" | "West">>;
}) {
  const matchup = useStudioMatchup(dates, games);
  // The URL moves to the new night before its lineups arrive. Keep this night up until they do.
  const ready = bundles.length === 0 || bundles.some((entry) => entry.date === matchup.selectedDate);
  const selectedDate = ready ? matchup.selectedDate : bundles[0]!.date;
  const night = ready
    ? matchup.night
    : games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const heldGame = night.some((entry) => entry.id === matchup.gameId) ? matchup.gameId : (night[0]?.id ?? null);
  const gameId = ready ? matchup.gameId : heldGame;
  const selectDate = matchup.selectDate;
  const selectGame = matchup.selectGame;
  const matchupView = useStudioMatchupView();
  const { sample, players, share, dist, bench, teamWindow, compare, attack, stat, rotation } = matchupView;
  const { setSample, setPlayers, setShare, setDist, setBench, setTeamWindow, setCompare, setAttack } = matchupView;
  const scroller = useRef<HTMLDivElement>(null);
  const game = night.find((entry) => entry.id === gameId);
  const bundle = bundles.find((entry) => entry.gameId === gameId && entry.date === game?.date);
  const lastFive = useMemo(() => (game ? lastFiveMatchup(game, games) : null), [game, games]);
  const lastEightGames = useMemo(() => (game ? lastFiveMatchup(game, games, LAST_EIGHT_GAMES) : null), [game, games]);
  const standings = useMemo(() => (game ? standingsBeforeMatchup(game, games, conferences) : null), [game, games, conferences]);
  const rest = useMemo(() => (game ? restMatchup(game, games) : null), [game, games]);
  const lastEightDays = useMemo(
    () => (rest && lastEightGames ? oddsLastEightDaysMatchup(rest, lastEightGames) : null),
    [rest, lastEightGames],
  );
  const selectorGames = useMemo(() => (game ? nightGames(game.date, games) : null), [game, games]);
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;
  // Players opens on its newest saved night, which can be later than tonight, so player links keep this matchup's night.
  const playerDate = selectedDate;
  const seasonLabel = league.seasonShortLabel;
  const stamp = useStampStudio();
  const [section] = useStudioMatchupSection();
  const firstId = night[0]?.id ?? null;
  const gameHref = (id: string) =>
    stamp(
      routes.studioMatchup(league.id, id === firstId ? undefined : id, dated, {
        window: sample,
        players,
        share,
        dist,
        bench,
        team: teamWindow,
        compare,
        attack,
        stat,
        rotation,
        section,
      }),
    );

  return (
    <>
      <StudioPageHeader
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={selectDate}
        game={
          game
            ? {
                night,
                selectedId: game.id,
                onSelect: selectGame,
                hrefFor: gameHref,
                lead: { label: "Players in this game", href: stamp(routes.studioPlayers(league.id, undefined, playerDate, game.id)) },
                label: <MatchupCrumbLabel game={game} />,
              }
            : undefined
        }
        scroller={scroller}
        overRow={
          game && selectorGames ? (
            <div data-header-games="" className="px-5 pt-2 sm:px-8">
              <TeamSelector
                games={selectorGames}
                currentId={game.id}
                hrefFor={(entry) => gameHref(entry.id)}
                label={`Games on ${formatWeekdayDate(game.date)}`}
              />
            </div>
          ) : undefined
        }
        wideRow={
          <StudioMatchupTop
            league={league.id}
            dates={dates}
            selectedDate={selectedDate}
            onSelectDate={selectDate}
            night={night}
            game={game}
            onSelectGame={selectGame}
            hrefFor={gameHref}
            date={playerDate}
          />
        }
        tabs={
          game && bundle ? (
            <StudioMatchupBar game={game} date={selectedDate} view={{ window: sample, players, share, dist, bench, team: teamWindow, compare, attack, stat, rotation }} container={scroller} />
          ) : undefined
        }
      />
      <div ref={scroller} data-page-scroller className="relative min-h-0 flex-1 overflow-y-auto px-5 pb-8 sm:px-8">
        {game && bundle && lastFive && lastEightDays && standings && rest && selectorGames ? (
          <>
            <div className="flex flex-col">
                <StudioMatchupOdds league={league.id} game={game} bundle={bundle} lastFive={lastFive} lastEightDays={lastEightDays} standings={standings} rest={rest} />
                <StudioMatchupCourt league={league.id} game={game} bundle={bundle} date={playerDate} />
                <StudioMatchupLineups
                  league={league.id}
                  game={game}
                  bundle={bundle}
                  date={playerDate}
                  sample={sample}
                  seasonLabel={seasonLabel}
                  onSample={setSample}
                  teamWindow={teamWindow}
                  onTeamWindow={setTeamWindow}
                  compare={compare}
                  onCompare={setCompare}
                  attack={attack}
                  onAttack={setAttack}
                />
                <StudioMatchupPlayers
                  key={`${game.id}-${players}`}
                  league={league.id}
                  game={game}
                  date={playerDate}
                  sample={players}
                  seasonLabel={seasonLabel}
                  onSample={setPlayers}
                  players={[...bundle.awayStarters, ...bundle.homeStarters, ...bundle.awayBench, ...bundle.homeBench]}
                />
                <StudioMatchupShare
                  gameAway={game.away}
                  gameHome={game.home}
                  away={[...bundle.awayStarters, ...bundle.awayBench]}
                  home={[...bundle.homeStarters, ...bundle.homeBench]}
                  sample={share}
                  seasonLabel={seasonLabel}
                  onSample={setShare}
                  stat={dist}
                  onStat={setDist}
                />
                <StudioMatchupBench game={game} bundle={bundle} sample={bench} seasonLabel={seasonLabel} onSample={setBench} />
                <StudioMatchupInjuries league={league.id} game={game} bundle={bundle} date={playerDate} />
            </div>
          </>
        ) : (
          <EmptyState className="mt-3 rounded-xl bg-card" title="No games posted" description="The matchup opens once a game is on the slate." />
        )}
      </div>
    </>
  );
}
