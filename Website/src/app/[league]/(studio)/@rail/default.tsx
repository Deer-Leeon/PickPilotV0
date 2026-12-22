/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** Any Studio page other than Players and Matchup has no resting list in the side card. */
export default function StudioRailDefault() {
  return null;
}
