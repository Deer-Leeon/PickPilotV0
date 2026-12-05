"use client";

import { useRef, type RefObject } from "react";
import { SectionNav } from "@/components/ui/SectionNav";
import type { Game } from "@/data/types";
import { formatRecord } from "@/lib/format";
import type { StudioMatchupView } from "@/lib/routes";
import { SECTION_ITEMS, sectionElementId } from "./matchupOptions";
import { useMatchupSections } from "./useMatchupSections";

/**
 * The section row that stays at the top of the Matchup scroll. It spans the
 * width, and the underline follows the section in view.
 */
export function StudioMatchupBar({
  game,
  date,
  view,
  container,
}: {
  game: Game;
  /** The slate date in view, tonight included. */
  date: string;
  view: Omit<StudioMatchupView, "section">;
  container: RefObject<HTMLElement | null>;
}) {
  const header = useRef<HTMLDivElement>(null);
  const { active, jump } = useMatchupSections({ container, header, gameId: game.id, date, view });

  return (
    <div ref={header} className="sticky top-0 z-20 bg-canvas pt-1">
      <h1 className="sr-only">
        {game.away.team.fullName} ({formatRecord(game.away.record)}) at {game.home.team.fullName} ({formatRecord(game.home.record)})
      </h1>
      <SectionNav
        label="Matchup sections"
        items={SECTION_ITEMS}
        active={active}
        elementId={sectionElementId}
        onSelect={jump}
        stretch
        className="w-full"
      />
    </div>
  );
}
