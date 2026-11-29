"use client";

import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, GameLines, GameMatchup, League, SlateDate } from "@/data/types";
import { SlipSheet } from "@/features/slip/SlipPanel";
import { useSlip } from "@/features/slip/useSlip";
import { BroadcastHud } from "./BroadcastHud";
import { BroadcastShell } from "./BroadcastShell";
import { MatchupCenter } from "./MatchupCenter";
import { StarterStrip } from "./StarterStrip";
import { HexMerge, readHexSpots, type HexBox } from "./HexMerge";
import { TeamHex } from "./TeamHex";
import { type CourtHover } from "./CourtLineupTokens";
import { sameDuel, type SelectedDuel } from "./duel";
import { gameStandOuts } from "./gameStandOut";
import { useBroadcastKeys } from "./useBroadcastKeys";

interface MatchupViewProps {
  league: League;
  games: readonly Game[];
  game: Game | null;
  date: SlateDate | undefined;
  matchup: GameMatchup | null;
  lines: GameLines | null;
  onSelectGame: (gameId: string) => void;
}

/** Starters, the court, and the same bottom card as the map. */
export function MatchupView({ league, games, game, date, matchup, lines, onSelectGame }: MatchupViewProps) {
  const { isOpen } = useSlip();
  const [duel, setDuel] = useState<{ gameId: string; selection: SelectedDuel } | null>(null);
  const [flight, setFlight] = useState<{ gameId: string; away: HexBox; home: HexBox } | null>(null);
  const [lineupGame, setLineupGame] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{ gameId: string; hover: CourtHover } | null>(null);
  const hexOpen = game !== null && flight?.gameId === game.id;
  const lineupOpen = game !== null && lineupGame === game.id;
  const selected = game && duel?.gameId === game.id ? duel.selection : null;
  const courtHover = game && hovered?.gameId === game.id ? hovered.hover : null;
  const selectGame = useCallback((gameId: string) => {
    setDuel(null);
    setHovered(null);
    setFlight(null);
    setLineupGame(null);
    onSelectGame(gameId);
  }, [onSelectGame]);
  const openHex = () => {
    if (!game) return;
    if (hexOpen) {
      setFlight(null);
      return;
    }
    const spots = readHexSpots();
    if (!spots) return;
    setFlight({ gameId: game.id, away: spots.away, home: spots.home });
  };
  const closeHex = useCallback(() => setFlight(null), []);
  const openLineup = () => {
    if (!game) return;
    if (lineupOpen) {
      setLineupGame(null);
      return;
    }
    setDuel(null);
    setLineupGame(game.id);
  };
  const closeLineup = useCallback(() => setLineupGame(null), []);
  useBroadcastKeys(games, game?.id ?? null, selectGame);
  const rosters = matchup?.rosters ?? null;
  const injuries = rosters
    ? [...rosters.away.injuries, ...rosters.home.injuries].filter((entry) => entry.status === "OUT")
    : [];

  const onHover = (hover: CourtHover | null) => {
    if (!game) return;
    setHovered(hover ? { gameId: game.id, hover } : null);
  };

  const onSelect = (selection: SelectedDuel) => {
    if (!game) return;
    setLineupGame(null);
    if (selected && sameDuel(selected, selection)) {
      setDuel(null);
      return;
    }
    setDuel({ gameId: game.id, selection });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key !== "Escape" || flight || lineupGame) return;
      setDuel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flight, lineupGame]);

  return (
    <>
      <BroadcastShell
        league={league}
        active="matchup"
        dates={date ? [date] : []}
        selectedDate={date?.date}
        gameId={game?.id ?? null}
        breadcrumb={game ? { away: game.away.team.abbr, home: game.home.team.abbr } : undefined}
      >
        {!game || !matchup ? (
          <div className="flex flex-1 items-center justify-center px-6">
            <EmptyState title="No matchup posted" description="The court appears once a game is on the slate." className="max-w-md" />
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto lg:flex lg:flex-col lg:overflow-hidden">
            <div
              key={game.id}
              className="animate-rise-in relative flex flex-col gap-3 p-3 lg:min-h-0 lg:flex-1 lg:grid lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_minmax(0,18rem)] lg:overflow-hidden"
            >
              <div className="relative z-10 order-2 min-h-0 lg:order-none lg:overflow-y-auto">
                <StarterStrip
                  league={league.id}
                  roster={matchup.rosters.away}
                  opponentAbbr={game.home.team.abbr}
                  atHome={false}
                  selected={selected}
                  hovered={courtHover}
                  onSelect={onSelect}
                  onHover={onHover}
                  onOpenLineup={openLineup}
                />
              </div>
              <MatchupCenter
                leagueId={league.id}
                seasonLabel={league.seasonLabel}
                awayAbbr={game.away.team.abbr}
                homeAbbr={game.home.team.abbr}
                matchup={matchup}
                game={game}
                lines={lines}
                selected={selected}
                hovered={courtHover}
                lineupOpen={lineupOpen}
                onSelect={onSelect}
                onHover={onHover}
                onCloseLineup={closeLineup}
                onCloseDuel={() => setDuel(null)}
              />
              <div className="relative z-10 order-3 min-h-0 lg:order-none lg:overflow-y-auto">
                <StarterStrip
                  league={league.id}
                  roster={matchup.rosters.home}
                  opponentAbbr={game.away.team.abbr}
                  atHome
                  selected={selected}
                  hovered={courtHover}
                  onSelect={onSelect}
                  onHover={onHover}
                  onOpenLineup={openLineup}
                />
              </div>
            </div>
            <div className="mx-4 mb-4 mt-2 flex min-h-0 items-stretch gap-4">
              <div className="relative hidden min-w-0 flex-1 lg:block">
                <TeamHex
                  abbr={game.away.team.abbr}
                  ranks={matchup.comparison.away.season.radar}
                  opponent={matchup.comparison.home.season.radar}
                  tone="away"
                  concealed={hexOpen}
                  onSelect={openHex}
                  className="absolute inset-0"
                />
              </div>
              <BroadcastHud
                league={league.id}
                games={games}
                game={game}
                selectedDate={date}
                standOuts={gameStandOuts(matchup.rosters, league.id)}
                onSelectGame={selectGame}
                variant="matchup"
                injuries={injuries}
              />
              <div className="relative hidden min-w-0 flex-1 lg:block">
                <TeamHex
                  abbr={game.home.team.abbr}
                  ranks={matchup.comparison.home.season.radar}
                  opponent={matchup.comparison.away.season.radar}
                  tone="home"
                  concealed={hexOpen}
                  onSelect={openHex}
                  className="absolute inset-0"
                />
              </div>
            </div>
          </div>
        )}
      </BroadcastShell>
      <SlipSheet open={isOpen} />
      {game && hexOpen && flight && matchup ? (
        <HexMerge
          awayAbbr={game.away.team.abbr}
          homeAbbr={game.home.team.abbr}
          away={matchup.comparison.away.season.radar}
          home={matchup.comparison.home.season.radar}
          origin={flight}
          onClose={closeHex}
          onOpenLineup={openLineup}
        />
      ) : null}
    </>
  );
}
