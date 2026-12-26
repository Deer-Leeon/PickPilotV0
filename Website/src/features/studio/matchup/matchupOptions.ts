import { matchupSectionsFor, STUDIO_MATCHUP_SECTION_LABELS, type StudioMatchupSection } from "@/lib/routes";

/** The Pre-game section shortcuts, in page order. */
export function sectionItems(leagueId: string) {
  return matchupSectionsFor(leagueId).map((id) => ({ id, label: STUDIO_MATCHUP_SECTION_LABELS[id] }));
}

/** Each section's element id, so a shortcut can link to it. */
export const sectionElementId = (section: StudioMatchupSection) => `matchup-${section}`;
