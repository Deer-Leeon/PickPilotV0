"use client";

import { useState } from "react";
import { CourtDuelOverlay } from "@/components/research/court/CourtDuelOverlay";
import type { CourtHover } from "@/components/research/court/CourtLineupTokens";
import { TacticalCourt } from "@/components/research/court/TacticalCourt";
import type { Game, GameRosters } from "@/data/types";
import type { SelectedDuel } from "@/lib/research/broadcast/duel";
import { routes } from "@/lib/routes";
import { teamAccent } from "../shared/teamAccent";
import { useStampStudio } from "../studioParams";
import { CourtDuelList } from "./CourtDuelList";

const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;

/** The court on its own, as wide as the section. */
export function StudioCourtField({ league, game, rosters, date }: { league: string; game: Game; rosters: GameRosters; date?: string }) {
  const [selected, setSelected] = useState<SelectedDuel | null>(null);
  const [hovered, setHovered] = useState<CourtHover | null>(null);
  const stamp = useStampStudio();
  const playerHref = (playerId: string) => stamp(routes.studioPlayers(league, playerId, date, game.id));
  const group = `duel-${game.id.replace(/[^A-Za-z0-9_-]/g, "")}`;
  const noneId = `${group}-none`;
  const duelId = (index: number) => `${group}-${index}`;
  const awayAccent = teamAccent(rosters.away.team);
  const homeAccent = teamAccent(rosters.home.team);
  const cards = (placement: "overlay" | "flow") =>
    POSITIONS.map((position, index) => (
      <div key={position} className={placement === "overlay" ? "court-duel-card absolute inset-0" : "court-duel-card"} data-duel={String(index)}>
        <CourtDuelOverlay
          placement={placement}
          league={league}
          selection={{ type: "starter", index }}
          away={rosters.away}
          home={rosters.home}
          playerHref={playerHref}
          closeFor={noneId}
          awayAccent={awayAccent}
          homeAccent={homeAccent}
        />
      </div>
    ));

  return (
    <div data-court="" className="@container/court flex flex-col gap-3">
      {/* Kept out of the drawing so a hidden token layer cannot swallow the check. */}
      <div className="sr-only">
        <input id={noneId} type="radio" name={group} data-court-clear="" defaultChecked onChange={() => setSelected(null)} />
        {POSITIONS.map((position, index) => (
          <input
            key={position}
            id={duelId(index)}
            type="radio"
            name={group}
            data-court-duel={String(index)}
            onChange={() => setSelected({ type: "starter", index })}
          />
        ))}
      </div>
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
          onSelect={setSelected}
          onHover={setHovered}
          duelId={duelId}
          listBelow
        />
        {/* On the court once the starters can be tapped. Below that the card follows the list. The card sits above the tokens. */}
        <div className="pointer-events-none absolute inset-0 z-50 hidden @md/court:block">{cards("overlay")}</div>
      </div>
      <div className="flex flex-col gap-3 @md/court:hidden">
        <div className="@md:hidden">
          <CourtDuelList away={rosters.away} home={rosters.home} selected={selected} duelId={duelId} />
        </div>
        {cards("flow")}
      </div>
    </div>
  );
}
