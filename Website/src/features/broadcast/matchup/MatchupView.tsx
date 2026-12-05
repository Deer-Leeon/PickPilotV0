"use client";

import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import type { Game, GameLines, GameMatchup, League, SlateDate } from "@/data/types";
import { sameDuel, type SelectedDuel } from "@/lib/research/broadcast/duel";
import { matchupSectionForTarget } from "@/lib/research/broadcast/matchupTargets";
import { routes, type GameSection, type Rotation } from "@/lib/routes";
import { BroadcastContextBar } from "../shell/BroadcastContextBar";
import { useBroadcastPalette, withBroadcastPalette } from "../shell/broadcastPalette";
import { isTypingTarget } from "@/lib/isTypingTarget";
import { useStepKeys } from "@/hooks/useStepKeys";
import { CourtInjuries } from "./CourtInjuries";
import type { CourtHover } from "@/components/research/court/CourtLineupTokens";
import { HexMerge, readHexSpots, type HexBox } from "./HexMerge";
import { MatchupComparison } from "./MatchupComparison";
import { MatchupHeader } from "./MatchupHeader";
import { MatchupLineups } from "@/components/research/court/MatchupLineups";
import { MatchupOdds } from "./MatchupOdds";

interface MatchupViewProps {
  league: League;
  dates: readonly SlateDate[];
  games: readonly Game[];
  game: Game | null;
  date: SlateDate | undefined;
  matchup: GameMatchup | null;
  lines: GameLines | null;
  section: GameSection;
  rotation: Rotation;
  onSelectGame: (gameId: string) => void;
  onSelectDate: (date: string) => void;
  onSection: (section: GameSection) => void;
  onRotation: (rotation: Rotation) => void;
}

/** One game: its header and section tabs over the section in view. Up and down step through the night's games. */
export function MatchupView({ league, dates, games, game, date, matchup, lines, section, rotation, onSelectGame, onSelectDate, onSection, onRotation }: MatchupViewProps) {
  const [duel, setDuel] = useState<{ gameId: string; selection: SelectedDuel } | null>(null);
  const [flight, setFlight] = useState<{ gameId: string; away: HexBox; home: HexBox } | null>(null);
  const [lineupGame, setLineupGame] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{ gameId: string; hover: CourtHover } | null>(null);
  const hexOpen = game !== null && flight?.gameId === game.id;
  const lineupOpen = game !== null && lineupGame === game.id;
  const selected = game && duel?.gameId === game.id ? duel.selection : null;
  const courtHover = game && hovered?.gameId === game.id ? hovered.hover : null;
  const dated = date?.isToday ? undefined : date?.date;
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
  /** The merged hexagon's lineup action: over to Lineups with the starters compared. */
  const lineupFromHex = () => {
    if (!game) return;
    setFlight(null);
    setDuel(null);
    setLineupGame(game.id);
    onSection("lineups");
  };
  useStepKeys({ ids: games.map((entry) => entry.id), selectedId: game?.id ?? null, onSelect: selectGame, wrap: true, digits: true, enabled: Boolean(game) });
  useLocateStandOut((targets, event) => {
    const reveal = matchup && targets[0] ? matchupSectionForTarget(targets[0], matchup.rosters) : null;
    if (!reveal) return;
    const needsRotation = reveal.rotation !== undefined && reveal.rotation !== rotation;
    if (reveal.section === section && !needsRotation) return;
    event.preventDefault();
    if (reveal.section !== section) onSection(reveal.section);
    if (reveal.rotation && needsRotation) onRotation(reveal.rotation);
  });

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
      if (isTypingTarget(event.target)) return;
      if (event.key !== "Escape" || flight || lineupGame) return;
      setDuel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flight, lineupGame]);

  const { palette } = useBroadcastPalette();
  const playerHref = (playerId: string) => withBroadcastPalette(routes.broadcastPlayers(league.id, { playerId, date: dated }), palette);

  return (
    <>
      <BroadcastContextBar
        dates={dates}
        selectedDate={date?.date ?? ""}
        onSelectDate={onSelectDate}
        game={
          game
            ? {
                night: games,
                selectedId: game.id,
                onSelect: selectGame,
                lead: { label: "Players in this game", href: withBroadcastPalette(routes.broadcastPlayers(league.id, { gameId: game.id, date: dated }), palette) },
              }
            : undefined
        }
      />
      {!game || !matchup ? (
        <div className="flex flex-1 items-center justify-center px-6">
          <EmptyState title="No matchup posted" description="The court appears once a game is on the slate." className="max-w-md" />
        </div>
      ) : (
        <div key={game.id} className="animate-rise-in flex flex-col @5xl:min-h-0 @5xl:flex-1">
          <MatchupHeader game={game} date={date} section={section} onSection={onSection} />
          <div role="tabpanel" aria-label={section} className="flex flex-col @5xl:min-h-0 @5xl:flex-1">
            {section === "odds" ? (
              <MatchupOdds league={league.id} game={game} lines={lines} />
            ) : section === "injuries" ? (
              <CourtInjuries away={matchup.rosters.away} home={matchup.rosters.home} />
            ) : section === "comparison" ? (
              <MatchupComparison game={game} matchup={matchup} seasonLabel={league.seasonLabel} hexOpen={hexOpen} onOpenHex={openHex} />
            ) : (
              <MatchupLineups
                league={league.id}
                game={game}
                matchup={matchup}
                rotation={rotation}
                onRotation={onRotation}
                selected={selected}
                hovered={courtHover}
                lineupOpen={lineupOpen}
                onSelect={onSelect}
                onHover={onHover}
                onOpenLineup={openLineup}
                onCloseLineup={closeLineup}
                onCloseDuel={() => setDuel(null)}
                playerHref={playerHref}
              />
            )}
          </div>
        </div>
      )}
      {game && hexOpen && flight && matchup ? (
        <HexMerge
          awayAbbr={game.away.team.abbr}
          homeAbbr={game.home.team.abbr}
          away={matchup.comparison.away.season.radar}
          home={matchup.comparison.home.season.radar}
          origin={flight}
          onClose={closeHex}
          onOpenLineup={lineupFromHex}
        />
      ) : null}
    </>
  );
}
