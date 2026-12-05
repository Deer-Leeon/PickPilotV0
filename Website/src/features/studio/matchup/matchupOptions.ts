import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { STUDIO_MATCHUP_SECTION_LABELS, STUDIO_MATCHUP_SECTIONS, type StudioMatchupSection } from "@/lib/routes";

/** The section shortcuts, in page order. */
export const SECTION_ITEMS = STUDIO_MATCHUP_SECTIONS.map((id) => ({ id, label: STUDIO_MATCHUP_SECTION_LABELS[id] }));

/** Each section's element id, so a shortcut can link to it. */
export const sectionElementId = (section: StudioMatchupSection) => `matchup-${section}`;

export const STAT_OPTIONS = EDGE_STATS.map((value) => ({ value, label: value }));