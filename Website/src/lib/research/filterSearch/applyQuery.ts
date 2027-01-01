import type { SeasonYear } from "@/lib/season";
import { chipKey, chipOn, isOpenRange, parseRangeToken, seasonsOf, tidyRange, turnOn, type LogFilterChoice } from "../logFilters";
import type { ParsedQuery } from "./parse";

export interface AppliedQuery {
  choice: LogFilterChoice;
  /** The tokens now on because of the phrase. */
  added: string[];
  /** A filter the phrase took off, and what took its place. */
  replaced: { from: string; to: string }[];
  /** Seasons he has no games in. */
  missingSeasons: SeasonYear[];
}

/** True when the phrase asks for something that can be turned on. */
export function hasActions(parsed: ParsedQuery): boolean {
  return parsed.tokens.length > 0 || parsed.seasons !== null || parsed.count !== null;
}

/** Puts a phrase on top of what is already on. Nothing is turned off unless its opposite was asked for, and a bare name keeps a range already set. */
export function applyQuery(choice: LogFilterChoice, parsed: ParsedQuery, seasons: readonly SeasonYear[]): AppliedQuery {
  const replaced: AppliedQuery["replaced"] = [];
  let next = choice;
  for (const typed of parsed.tokens) {
    const range = parseRangeToken(typed);
    const token = range ? tidyRange(range) : typed;
    if (range && isOpenRange(range) && chipOn(next.chips, range.id)) continue;
    if (next.chips.includes(token)) continue;
    const after = turnOn(next, token);
    const kept = new Set(after.chips);
    for (const from of next.chips) {
      const before = parseRangeToken(from);
      if (!kept.has(from) && !(before && isOpenRange(before))) replaced.push({ from, to: token });
    }
    next = after;
  }
  const wanted = parsed.seasons ?? [];
  const has = wanted.filter((year) => seasons.includes(year));
  if (has.length > 0) next = { ...next, scope: seasonsOf(has) };
  if (parsed.count !== null) next = { ...next, count: parsed.count };
  const asked = new Set(parsed.tokens.map(chipKey));
  return { choice: next, added: next.chips.filter((chip) => asked.has(chipKey(chip))), replaced, missingSeasons: wanted.filter((year) => !seasons.includes(year)) };
}
