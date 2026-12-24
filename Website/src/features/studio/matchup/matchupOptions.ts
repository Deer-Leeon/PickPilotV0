import { matchupSectionsFor, STUDIO_MATCHUP_SECTION_LABELS, type StudioMatchupSection } from "@/lib/routes";

/** The section shortcuts, in page order. */
export function sectionItems(leagueId: string, isFinal = false) {
  return matchupSectionsFor(leagueId, isFinal).map((id) => ({ id, label: STUDIO_MATCHUP_SECTION_LABELS[id] }));
}

/** Each section's element id, so a shortcut can link to it. */
export const sectionElementId = (section: StudioMatchupSection) => `matchup-${section}`;
