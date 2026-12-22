import { colorDistance, liftForContrast } from "@/lib/color";

/** Studio's card shade. Must equal `--color-card` in the `.theme-studio` block of globals.css; a test checks it. */
export const STUDIO_CARD = "#20242B";

/** The grey a club's mark takes when its colour would blur into the other club's. */
export const NEUTRAL_ACCENT = "#9CA3AF";

/** Two accents closer than this read as one colour on a ring or a bar. */
const DISTINCT = 90;

/** A team's stored colour, lifted only where it would disappear on a Studio card. */
export function teamAccent(team: { color: string }): string {
  return liftForContrast(team.color, STUDIO_CARD, 3);
}

/**
 * Both clubs' accents for one chart. When they are too alike, the club
 * that is not `focus` turns grey, so the two marks stay apart.
 */
export function pairAccents(
  away: { color: string },
  home: { color: string },
  focus: "away" | "home",
): { away: string; home: string } {
  const pair = { away: teamAccent(away), home: teamAccent(home) };
  if (colorDistance(pair.away, pair.home) >= DISTINCT) return pair;
  return focus === "away" ? { ...pair, home: NEUTRAL_ACCENT } : { ...pair, away: NEUTRAL_ACCENT };
}

/**
 * Chart colours for one Matchup. The away club keeps its colour; when the two
 * are too alike the home club's data turns grey, on Odds and Team comparison alike.
 */
export function matchupAccents(away: { color: string }, home: { color: string }): { away: string; home: string } {
  return pairAccents(away, home, "away");
}
