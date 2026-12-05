"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Game, GameMatchup } from "@/data/types";
import type { SelectedDuel } from "@/lib/research/broadcast/duel";
import { ROTATION_OPTIONS, type Rotation } from "@/lib/routes";
import { CourtDuelOverlay } from "./CourtDuelOverlay";
import type { CourtHover } from "./CourtLineupTokens";
import { CourtNotes } from "./CourtNotes";
import { LineupFaceOff } from "./LineupFaceOff";
import { StarterStrip } from "./StarterStrip";
import { TacticalCourt } from "./TacticalCourt";

interface MatchupLineupsProps {
  league: string;
  game: Game;
  matchup: GameMatchup;
  rotation: Rotation;
  onRotation: (rotation: Rotation) => void;
  selected: SelectedDuel | null;
  hovered: CourtHover | null;
  lineupOpen: boolean;
  onSelect: (selection: SelectedDuel) => void;
  onHover: (hover: CourtHover | null) => void;
  onOpenLineup: () => void;
  onCloseLineup: () => void;
  onCloseDuel: () => void;
  /** Where a player's Research action goes. */
  playerHref: (playerId: string) => string;
}

/**
 * The court between the two sides' starter strips. From the container's
 * `@5xl` up the three fill the screen side by side; below it the court comes
 * first and the strips follow.
 */
export function MatchupLineups({
  league,
  game,
  matchup,
  rotation,
  onRotation,
  selected,
  hovered,
  lineupOpen,
  onSelect,
  onHover,
  onOpenLineup,
  onCloseLineup,
  onCloseDuel,
  playerHref,
}: MatchupLineupsProps) {
  const { rosters, comparison } = matchup;
  const strip = (side: "away" | "home") => (
    <div className="relative z-10 order-2 min-h-0 @5xl:order-none @5xl:overflow-y-auto">
      <StarterStrip
        league={league}
        roster={rosters[side]}
        opponentAbbr={side === "away" ? game.home.team.abbr : game.away.team.abbr}
        atHome={side === "home"}
        selected={selected}
        hovered={hovered}
        onSelect={onSelect}
        onHover={onHover}
        onOpenLineup={onOpenLineup}
        rotation={rotation}
        playerHref={playerHref}
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-3 p-3 @5xl:grid @5xl:min-h-0 @5xl:flex-1 @5xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_minmax(0,18rem)] @5xl:overflow-hidden">
      {strip("away")}
      <div className="flex flex-col gap-3 @5xl:min-h-0">
        <SegmentedControl label="Players" options={ROTATION_OPTIONS} value={rotation} onChange={onRotation} font="sans" className="self-start" />
        <div className="relative aspect-[940/500] w-full @3xl:min-h-64 @5xl:aspect-auto @5xl:min-h-0 @5xl:flex-1" data-matchup-court>
          <TacticalCourt
            awayAbbr={game.away.team.abbr}
            homeAbbr={game.home.team.abbr}
            awayRoster={rosters.away}
            homeRoster={rosters.home}
            notesVisible={selected === null}
            selected={selected}
            hovered={hovered}
            onSelect={onSelect}
            onHover={onHover}
          />
          <div className="hidden @3xl:contents">
            {lineupOpen ? <LineupFaceOff league={league} away={rosters.away} home={rosters.home} onClose={onCloseLineup} /> : null}
            {selected ? (
              <CourtDuelOverlay
                key={duelKey(selected)}
                league={league}
                selection={selected}
                away={rosters.away}
                home={rosters.home}
                playerHref={playerHref}
                onClose={onCloseDuel}
              />
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-3 @3xl:hidden">
          {lineupOpen ? <LineupFaceOff placement="flow" league={league} away={rosters.away} home={rosters.home} onClose={onCloseLineup} /> : null}
          {selected ? (
            <CourtDuelOverlay
              key={duelKey(selected)}
              placement="flow"
              league={league}
              selection={selected}
              away={rosters.away}
              home={rosters.home}
              playerHref={playerHref}
              onClose={onCloseDuel}
            />
          ) : null}
        </div>
        <CourtNotes awayAbbr={game.away.team.abbr} homeAbbr={game.home.team.abbr} away={comparison.away.season} home={comparison.home.season} />
      </div>
      {strip("home")}
    </div>
  );
}

function duelKey(selection: SelectedDuel): string {
  return selection.type === "starter" ? `starter-${selection.index}` : `bench-${selection.side}-${selection.playerId}`;
}
