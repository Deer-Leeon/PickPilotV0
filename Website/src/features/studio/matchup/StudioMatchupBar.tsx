"use client";

import type { RefObject } from "react";
import { SectionNav } from "@/components/ui/SectionNav";
import type { Game } from "@/data/types";
import { formatRecord } from "@/lib/format";
import type { StudioMatchupView } from "@/lib/routes";
import { SECTION_ITEMS, sectionElementId } from "./matchupOptions";
import { useMatchupSections } from "./useMatchupSections";

/**
 * The section tabs in the Matchup header, above the scroll area. They span
 * the width, and the underline follows the section in view.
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
  const { active, jump } = useMatchupSections({ container, gameId: game.id, date, view });

  return (
    <div className="px-5 sm:px-8 sm:pt-1">
      <h1 className="sr-only">
        {game.away.rank != null ? `${game.away.rank} ` : ""}
        {game.away.team.fullName} ({formatRecord(game.away.record)}) {game.neutral === true ? "vs" : "at"}{" "}
        {game.home.rank != null ? `${game.home.rank} ` : ""}
        {game.home.team.fullName} ({formatRecord(game.home.record)})
        {game.neutral === true ? ", Neutral" : ""}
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
