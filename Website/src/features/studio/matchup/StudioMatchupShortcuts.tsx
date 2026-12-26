"use client";

import { SectionNav } from "@/components/ui/SectionNav";
import type { StudioMatchupSection } from "@/lib/routes";
import { sectionElementId, sectionItems } from "./matchupOptions";

/** Pre-game section shortcuts, the first row inside the scroll area. */
export function StudioMatchupShortcuts({
  league,
  active,
  onSelect,
}: {
  league: string;
  active: StudioMatchupSection;
  onSelect: (section: StudioMatchupSection) => void;
}) {
  return (
    <SectionNav
      label="Matchup sections"
      items={sectionItems(league)}
      active={active}
      elementId={sectionElementId}
      onSelect={onSelect}
      stretch
      className="w-full pt-2"
    />
  );
}
