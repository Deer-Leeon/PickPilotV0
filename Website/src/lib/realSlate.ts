/**
 * A day with no games, used to check that the pages open on the next night.
 * The live site uses the Eastern calendar day, not this pin.
 * `realSchedule.test.ts` checks that night still matches the file.
 */
export const REAL_SLATE_PIN = "2026-12-09";

/** Left out of Games and Matchup links, the way the sample slate leaves its own today out. */
export const REAL_SLATE_TONIGHT = "2026-12-10";
