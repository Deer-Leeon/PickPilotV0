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

/** Both standings named, with the fill a badge takes. */
export interface LineupLabel {
  label: "Confirmed starters" | "Expected starters";
  note: string | null;
  tone: "good" | "warn";
}

/** The lineups (Matchup and the gallery) name a confirmed lineup as well as an expected one. */
export function lineupLabel(status: LineupStanding): LineupLabel {
  if (status === "confirmed") return { label: "Confirmed starters", note: null, tone: "good" };
  return { label: "Expected starters", note: "Not locked in", tone: "warn" };
}
