export type LineupStanding = "confirmed" | "projected";

export interface ExpectedLineupWords {
  /** The matchup court and the lineups section. */
  starters: string;
  /** The players head-to-head card. */
  matchup: string;
  note: string;
}

/** A projected lineup is named as expected. A confirmed lineup adds no words. */
export function expectedLineup(status: LineupStanding): ExpectedLineupWords | null {
  if (status !== "projected") return null;
  return { starters: "Expected starters", matchup: "Expected matchup", note: "Not locked in" };
}
