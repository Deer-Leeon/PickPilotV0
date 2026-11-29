"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Game, GameLines, GameMatchup } from "@/data/types";
import { CourtDuelOverlay } from "./CourtDuelOverlay";
import { type CourtHover } from "./CourtLineupTokens";
import { CourtInjuries } from "./CourtInjuries";
import { CourtLines } from "./CourtLines";
import { CourtStatBars } from "./CourtStatBars";
import { LineupFaceOff } from "./LineupFaceOff";
import { RankRibbon } from "./RankRibbon";
import { TacticalCourt } from "./TacticalCourt";
import type { SelectedDuel } from "./duel";

interface MatchupCenterProps {
  leagueId: string;
  seasonLabel: string;
  awayAbbr: string;
  homeAbbr: string;
  matchup: GameMatchup;
  game: Game;
  lines: GameLines | null;
  selected: SelectedDuel | null;
  hovered: CourtHover | null;
  lineupOpen: boolean;
  onSelect: (selection: SelectedDuel) => void;
  onHover: (hover: CourtHover | null) => void;
  onCloseLineup: () => void;
  onCloseDuel: () => void;
}

/** The rank ribbon and the center: the court, or the offense-against-defense bars. */
export function MatchupCenter({
  leagueId,
  seasonLabel,
  awayAbbr,
  homeAbbr,
  matchup,
  game,
  lines,
  selected,
  hovered,
  lineupOpen,
  onSelect,
  onHover,
  onCloseLineup,
  onCloseDuel,
}: MatchupCenterProps) {
  const [center, setCenter] = useState<"court" | "bars" | "lines" | "injuries">("court");

  return (
    <div className="flex min-h-64 flex-col gap-3 lg:min-h-0">
      <RankRibbon away={matchup.comparison.away.season} home={matchup.comparison.home.season} />
      <div className="flex items-center">
        <SegmentedControl
          label="Center view"
          font="sans"
          value={center}
          onChange={setCenter}
          options={[
            { value: "court", label: "Court" },
            { value: "bars", label: "Stat Bars" },
            { value: "lines", label: "Lines" },
            { value: "injuries", label: "Injuries" },
          ]}
        />
      </div>
      <div className="relative min-h-0 flex-1" data-matchup-court>
        {center === "bars" ? (
          <CourtStatBars
            awayAbbr={awayAbbr}
            homeAbbr={homeAbbr}
            away={matchup.comparison.away}
            home={matchup.comparison.home}
            seasonLabel={seasonLabel}
          />
        ) : center === "lines" ? (
          <CourtLines league={leagueId} game={game} lines={lines} />
        ) : center === "injuries" ? (
          <CourtInjuries away={matchup.rosters.away} home={matchup.rosters.home} />
        ) : (
          <>
            <TacticalCourt
              awayAbbr={awayAbbr}
              homeAbbr={homeAbbr}
              away={matchup.comparison.away.season}
              home={matchup.comparison.home.season}
              awayRoster={matchup.rosters.away}
              homeRoster={matchup.rosters.home}
              notesVisible={selected === null}
              selected={selected}
              hovered={hovered}
              onSelect={onSelect}
              onHover={onHover}
            />
            {lineupOpen ? (
              <LineupFaceOff league={leagueId} away={matchup.rosters.away} home={matchup.rosters.home} onClose={onCloseLineup} />
            ) : null}
            {selected ? (
              <CourtDuelOverlay
                key={duelKey(selected)}
                league={leagueId}
                selection={selected}
                away={matchup.rosters.away}
                home={matchup.rosters.home}
                onClose={onCloseDuel}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function duelKey(selection: SelectedDuel): string {
  return selection.type === "starter" ? `starter-${selection.index}` : `bench-${selection.side}-${selection.playerId}`;
}
