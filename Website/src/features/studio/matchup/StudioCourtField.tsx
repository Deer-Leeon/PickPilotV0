"use client";

import { useState } from "react";
import { CourtDuelOverlay } from "@/components/research/court/CourtDuelOverlay";
import type { CourtHover } from "@/components/research/court/CourtLineupTokens";
import { TacticalCourt } from "@/components/research/court/TacticalCourt";
import type { Game, GameRosters } from "@/data/types";
import { sameDuel, type SelectedDuel } from "@/lib/research/broadcast/duel";
import { routes } from "@/lib/routes";
import { useStampStudio } from "../studioParams";
import { CourtDuelList } from "./CourtDuelList";

/** The court on its own, as wide as the section. */
export function StudioCourtField({ league, game, rosters, date }: { league: string; game: Game; rosters: GameRosters; date?: string }) {
  const [selected, setSelected] = useState<SelectedDuel | null>(null);
  const [hovered, setHovered] = useState<CourtHover | null>(null);
  const stamp = useStampStudio();
  const playerHref = (playerId: string) => stamp(routes.studioPlayers(league, playerId, date, game.id));
  const onSelect = (selection: SelectedDuel) => setSelected((current) => (current && sameDuel(current, selection) ? null : selection));

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[940/500] w-full" data-matchup-court>
        <TacticalCourt
          awayAbbr={game.away.team.abbr}
          homeAbbr={game.home.team.abbr}
          awayRoster={rosters.away}
          homeRoster={rosters.home}
          notesVisible={selected === null}
          bare
          selected={selected}
          hovered={hovered}
          onSelect={onSelect}
          onHover={setHovered}
          listBelow
        />
        <div className="hidden @3xl:contents">
          {selected ? (
            <CourtDuelOverlay
              key={duelKey(selected)}
              league={league}
              selection={selected}
              away={rosters.away}
              home={rosters.home}
              playerHref={playerHref}
              onClose={() => setSelected(null)}
            />
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-3 @3xl:hidden">
        {/* The court's own container is as wide as this one, so the list shows exactly where the tokens stop answering taps. */}
        <div className="@md:hidden">
          <CourtDuelList away={rosters.away} home={rosters.home} selected={selected} onSelect={onSelect} />
        </div>
        {selected ? (
          <CourtDuelOverlay
            key={duelKey(selected)}
            placement="flow"
            league={league}
            selection={selected}
            away={rosters.away}
            home={rosters.home}
            playerHref={playerHref}
            onClose={() => setSelected(null)}
          />
        ) : null}
      </div>
    </div>
  );
}

function duelKey(selection: SelectedDuel): string {
  return selection.type === "starter" ? `starter-${selection.index}` : `bench-${selection.side}-${selection.playerId}`;
}
