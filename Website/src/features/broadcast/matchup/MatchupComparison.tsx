"use client";

import type { Game, GameMatchup } from "@/data/types";
import { CourtStatBars } from "./CourtStatBars";
import { RankRibbon } from "./RankRibbon";
import { TeamHex } from "./TeamHex";

interface MatchupComparisonProps {
  game: Game;
  matchup: GameMatchup;
  seasonLabel: string;
  /** The hexagons are hidden while the merged one is open. */
  hexOpen: boolean;
  onOpenHex: () => void;
}

/**
 * The two teams side by side: the season rank ribbon, each team's hexagon
 * (choosing one lays both over each other), and the offense-against-defense
 * bars. From the container's `@5xl` the bars sit between the hexagons.
 */
export function MatchupComparison({ game, matchup, seasonLabel, hexOpen, onOpenHex }: MatchupComparisonProps) {
  const { away, home } = matchup.comparison;
  return (
    <div className="flex flex-col gap-3 p-3 sm:px-4">
      <RankRibbon away={away.season} home={home.season} />
      <div className="grid grid-cols-2 gap-3 @5xl:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_minmax(0,16rem)]">
        <TeamHex
          abbr={game.away.team.abbr}
          ranks={away.season.radar}
          opponent={home.season.radar}
          tone="away"
          concealed={hexOpen}
          onSelect={onOpenHex}
          className="h-56 @5xl:h-auto @5xl:min-h-64"
        />
        <div className="order-last col-span-2 @5xl:order-none @5xl:col-span-1">
          <CourtStatBars awayAbbr={game.away.team.abbr} homeAbbr={game.home.team.abbr} away={away} home={home} seasonLabel={seasonLabel} />
        </div>
        <TeamHex
          abbr={game.home.team.abbr}
          ranks={home.season.radar}
          opponent={away.season.radar}
          tone="home"
          concealed={hexOpen}
          onSelect={onOpenHex}
          className="h-56 @5xl:h-auto @5xl:min-h-64"
        />
      </div>
      <p className="text-caption text-fg-muted">Choose either hexagon to lay the two teams over each other.</p>
    </div>
  );
}
