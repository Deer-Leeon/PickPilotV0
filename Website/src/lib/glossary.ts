import type { Grade, StatId } from "@/data/types";
import { GRADE_ORDER } from "@/lib/research/grades";
import { SOFT_RANK_THRESHOLD, TOUGH_RANK_THRESHOLD } from "@/lib/research/matchup";
import { STAT_FAMILIES, statNoun } from "@/lib/research/stats";

/** Plain-English definitions for the abbreviations a first-time visitor meets. */

export interface Definition {
  term: string;
  definition: string;
}

export const GLOSSARY = {
  MIN: { term: "MIN", definition: "Minutes played per game." },
  USG: { term: "USG%", definition: "Usage rate: the share of his team's plays that end with his shot, free throws or turnover while he is on the court." },
  FGA: { term: "FGA", definition: "Field-goal attempts: shots he takes per game, free throws not included." },
  L3: { term: "L3", definition: "His last 3 games." },
  L5: { term: "L5", definition: "His last 5 games." },
  L10: { term: "L10", definition: "His last 10 games." },
  SEASON: { term: "Season", definition: "Every game he has played in the seasons the chart has on. Games he missed are not counted." },
  PRIOR: { term: "25/26", definition: "Every game he played in 2025-26. Games he missed are not counted, and a player who did not play is left blank." },
  SAMPLE: {
    term: "Sample",
    definition: "Which games the numbers use: L5 and L10 are the last 5 or 10 games in the seasons the chart has on; Season is every game in those seasons; 25/26 is every game in 2025-26. Games a player missed are left out.",
  },
  MATCHUP_SAMPLE: {
    term: "Sample",
    definition:
      "Which games these numbers use. H2H is against tonight's opponent, this season and last. L5, L10 and L20 are his last 5, 10 and 20 games this season. Season is this season. 2025 is last season. Games he missed are left out, and a sample with no games is left blank.",
  },
  ATS: { term: "ATS", definition: "Against the spread: how often a team covered the posted point spread." },
  OU: { term: "O/U", definition: "Over/under: the posted total points both teams score together." },
  PPG: { term: "PPG", definition: "Points per game." },
  PPP: { term: "PPP", definition: "Points per possession on that kind of play. Above 1.00 is efficient." },
  PACE: { term: "Pace", definition: "Possessions a team plays per 48 minutes. Higher pace means more shots for both sides." },
  DEF_VS_POS: {
    term: "Def vs position",
    definition: `How tonight's opponent ranks at defending this position, from #1 (toughest) to #30 (softest). #${TOUGH_RANK_THRESHOLD} or better is a tough matchup, #${SOFT_RANK_THRESHOLD} or worse a soft one.`,
  },
  TREND: {
    term: "Add to chart",
    definition:
      "Optional: one more number drawn over the bars for each game, such as the opponent's defense or his minutes. Off at first, so the chart shows the games and the prop line only.",
  },
  HIT_RATE: { term: "Hit rate", definition: "How often he went over the line in the games shown. Over means strictly more than the line." },
  GRADE: {
    term: "Grade",
    definition: `PickPilot's rating for this pick, from ${GRADE_ORDER[0]} (strongest) to ${GRADE_ORDER[GRADE_ORDER.length - 1]} (weakest). It comes with the data; this page does not work it out.`,
  },
} as const satisfies Record<string, Definition>;

export type GlossaryKey = keyof typeof GLOSSARY;

export function explain(key: GlossaryKey): Definition {
  return GLOSSARY[key];
}

/** "R+A" → "Rebounds + assists". */
export function explainStat(stat: StatId): Definition {
  const family = STAT_FAMILIES[stat];
  if (family.kind === "yesno") {
    return { term: family.shortLabel, definition: `${family.label}: 10 or more in at least ${family.tens === 3 ? "three" : "two"} of points, rebounds, assists, steals and blocks.` };
  }
  if (family.kind === "weighted") {
    return { term: family.shortLabel, definition: `${statNoun(stat)}: points 1, rebounds 1.2, assists 1.5, steals 3, blocks 3, turnovers -1.` };
  }
  const words = statNoun(stat);
  return { term: family.shortLabel, definition: words.charAt(0).toUpperCase() + words.slice(1) };
}

/** Where one grade sits on the scale. */
export function explainGrade(grade: Grade): Definition {
  const position = GRADE_ORDER.indexOf(grade) + 1;
  return {
    term: `Grade ${grade}`,
    definition: `${GLOSSARY.GRADE.definition} ${grade} is ${ordinal(position)} of ${GRADE_ORDER.length} on the scale.`,
  };
}

function ordinal(value: number): string {
  if (value === 1) return "the top";
  const suffix = value === 2 ? "nd" : value === 3 ? "rd" : "th";
  return `${value}${suffix}`;
}
