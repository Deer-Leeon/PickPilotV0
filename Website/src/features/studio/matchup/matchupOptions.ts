import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { GAME_SECTIONS, GAME_SECTION_LABELS, type GameSection } from "@/lib/routes";

/** The section shortcuts, in page order. */
export const SECTION_ITEMS = GAME_SECTIONS.map((id) => ({ id, label: GAME_SECTION_LABELS[id] }));

/** Each section's element id, so a shortcut can link to it. */
export const sectionElementId = (section: GameSection) => `matchup-${section}`;

export const STAT_OPTIONS = EDGE_STATS.map((value) => ({ value, label: value }));