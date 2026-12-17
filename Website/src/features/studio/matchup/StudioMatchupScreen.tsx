"use client";

import { useRef } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, SlateDate } from "@/data/types";
import { routes } from "@/lib/routes";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { useStampStudio, useStudioMatchup, useStudioMatchupSection, useStudioMatchupView } from "../studioParams";
import { surface } from "../shared/styles";
import { StudioMatchupBar } from "./StudioMatchupBar";
import { StudioMatchupCourt } from "./StudioMatchupCourt";
import { MatchupCrumbLabel, StudioMatchupTop } from "./StudioMatchupTop";
import { StudioMatchupInjuries } from "./StudioMatchupInjuries";
import { StudioMatchupLineups } from "./StudioMatchupLineups";
import { StudioMatchupOdds } from "./StudioMatchupOdds";
import { StudioMatchupPlayers } from "./StudioMatchupPlayers";
import { StudioShareBars } from "./StudioShareBars";
import type { StudioMatchupBundle } from "./studioDuel";

/**
 * The game in the URL on one page: odds, the court, then the lineups, under a
 * header that stays on screen. On a phone its crumb row folds away on a
 * scroll down, leaving the section tabs.
 */
export function StudioMatchupScreen({
  league,
  dates,
  games,
  bundles,
}: {
  league: League;
  dates: readonly SlateDate[];
  games: readonly Game[];
  bundles: readonly StudioMatchupBundle[];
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
  const { sample, players, share, teamWindow, stat, rotation, setSample, setPlayers, setShare, setTeamWindow } = useStudioMatchupView();
  const scroller = useRef<HTMLDivElement>(null);
  const game = night.find((entry) => entry.id === gameId);
  const bundle = bundles.find((entry) => entry.gameId === gameId && entry.date === game?.date);
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;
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
        team: teamWindow,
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
                lead: { label: "Players in this game", href: stamp(routes.studioPlayers(league.id, undefined, dated, game.id)) },
                label: <MatchupCrumbLabel game={game} />,
              }
            : undefined
        }
        scroller={scroller}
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
            date={dated}
          />
        }
        tabs={
          game && bundle ? (
            <StudioMatchupBar game={game} date={selectedDate} view={{ window: sample, players, share, team: teamWindow, stat, rotation }} container={scroller} />
          ) : undefined
        }
      />
      <div ref={scroller} data-page-scroller className="relative min-h-0 flex-1 overflow-y-auto px-5 pb-8 sm:px-8">
        {game && bundle ? (
          <>
            <div className={`${surface} mt-3 px-3 py-2 sm:px-4 sm:py-3`}>
                <StudioMatchupOdds league={league.id} game={game} bundle={bundle} />
                <StudioMatchupCourt league={league.id} game={game} bundle={bundle} date={dated} />
                <StudioMatchupLineups
                  league={league.id}
                  game={game}
                  bundle={bundle}
                  date={dated}
                  sample={sample}
                  seasonLabel={seasonLabel}
                  onSample={setSample}
                  teamWindow={teamWindow}
                  onTeamWindow={setTeamWindow}
                />
                <StudioMatchupPlayers
                  key={`${game.id}-${players}`}
                  league={league.id}
                  game={game}
                  date={dated}
                  sample={players}
                  seasonLabel={seasonLabel}
                  onSample={setPlayers}
                  players={[...bundle.awayStarters, ...bundle.homeStarters, ...bundle.awayBench, ...bundle.homeBench]}
                />
                <StudioShareBars
                  gameAway={game.away}
                  gameHome={game.home}
                  away={[...bundle.awayStarters, ...bundle.awayBench]}
                  home={[...bundle.homeStarters, ...bundle.homeBench]}
                  sample={share}
                  seasonLabel={seasonLabel}
                  onSample={setShare}
                />
                <StudioMatchupInjuries league={league.id} game={game} bundle={bundle} date={dated} />
            </div>
          </>
        ) : (
          <EmptyState className="mt-3 rounded-xl bg-card" title="No games posted" description="The matchup opens once a game is on the slate." />
        )}
      </div>
    </>
  );
}
