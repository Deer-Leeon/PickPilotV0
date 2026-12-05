"use client";

import { useRef } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, SlateDate } from "@/data/types";
import { useStudioMatchup, useStudioMatchupView } from "../studioParams";
import { surface } from "../shared/styles";
import { StudioMatchupBar } from "./StudioMatchupBar";
import { StudioMatchupCourt } from "./StudioMatchupCourt";
import { StudioMatchupTop } from "./StudioMatchupTop";
import { StudioMatchupInjuries } from "./StudioMatchupInjuries";
import { StudioMatchupLineups } from "./StudioMatchupLineups";
import { StudioMatchupOdds } from "./StudioMatchupOdds";
import { StudioMatchupPlayers } from "./StudioMatchupPlayers";
import { StudioShareBars } from "./StudioShareBars";
import type { StudioMatchupBundle } from "./studioDuel";

/**
 * The game in the URL on one page: odds, the court, then the lineups, under a
 * header that stays on screen.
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
  const { selectedDate, selectDate, night, gameId, selectGame } = useStudioMatchup(dates, games);
  const { sample, players, share, teamWindow, stat, rotation, setSample, setPlayers, setShare, setTeamWindow } = useStudioMatchupView();
  const scroller = useRef<HTMLDivElement>(null);
  const bundle = bundles.find((entry) => entry.gameId === gameId);
  const game = night.find((entry) => entry.id === gameId);
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;

  return (
    <>
      <StudioMatchupTop
        league={league.id}
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={selectDate}
        night={night}
        game={game}
        onSelectGame={selectGame}
        date={dated}
      />
      {/* No top padding: the sticky header would stop short of the edge by that much. */}
      {/* Anchoring would hold the section still when the header closes up, and give the height straight back. */}
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto px-5 pb-8 [overflow-anchor:none] sm:px-8">
        {game && bundle ? (
          <>
            <StudioMatchupBar game={game} date={selectedDate} view={{ window: sample, players, share, team: teamWindow, stat, rotation }} container={scroller} />
            <div className={`${surface} mt-3 px-3 py-2 sm:px-4 sm:py-3`}>
              <StudioMatchupOdds league={league.id} game={game} bundle={bundle} />
              <StudioMatchupCourt league={league.id} game={game} bundle={bundle} date={dated} />
              <StudioMatchupLineups
                league={league.id}
                game={game}
                bundle={bundle}
                date={dated}
                sample={sample}
                seasonLabel={league.seasonShortLabel}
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
                seasonLabel={league.seasonShortLabel}
                onSample={setPlayers}
                players={[...bundle.awayStarters, ...bundle.homeStarters, ...bundle.awayBench, ...bundle.homeBench]}
              />
              <StudioShareBars
                gameAway={game.away}
                gameHome={game.home}
                away={[...bundle.awayStarters, ...bundle.awayBench]}
                home={[...bundle.homeStarters, ...bundle.homeBench]}
                sample={share}
                seasonLabel={league.seasonShortLabel}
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
