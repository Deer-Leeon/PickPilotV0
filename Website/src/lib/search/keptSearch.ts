import type { StatId } from "@/data/types";
import { parseQuery, type ParsedQuery } from "./parseQuery";
import type { SlateIndex } from "./slateIndex";
import { matchSlate, searchSlate, type PlayerHit, type SlateContext, type SlateHit, type SlateResults, type SlateSection } from "./slateSearch";

/** How many more results one press shows. */
export const MORE_RESULTS = 20;

type Words = Pick<SlateIndex, "lastNight" | "isName" | "startsName">;

export function readSlateQuery(index: Words, text: string, today: string): ParsedQuery {
  return parseQuery(text, { today, lastNight: index.lastNight, isName: index.isName, startsName: index.startsName });
}

/** The stat typed in a query, when it is on offer. */
export function typedStat(parsed: ParsedQuery | null, offered: readonly StatId[]): StatId | null {
  const stat = parsed?.stat;
  return stat && offered.includes(stat) ? stat : null;
}

/** The query left once its typed stat is chosen. Null when nothing else was typed. */
export function withoutStat(parsed: ParsedQuery): string | null {
  const chip = parsed.chips.find((entry) => entry.kind === "stat");
  return chip?.without.trim() || null;
}

/**
 * The query to carry along when a player is opened from its results. A typed
 * stat comes out unless it was all that was typed, and a day counted from
 * today becomes a date before the search moves to another night.
 */
export function keptQuery(parsed: ParsedQuery, text: string, moving: boolean): string {
  const stat = parsed.chips.some((chip) => chip.kind === "stat");
  const day = moving ? parsed.chips.find((chip) => chip.kind === "day" && chip.dated) : undefined;
  if (day?.dated) return (stat ? day.datedWithoutStat : day.dated) || day.dated;
  return (stat ? withoutStat(parsed) : null) ?? text;
}

/** The order results were in when one was opened. */
export interface HeldOrder {
  query: string;
  date: string;
  sections: { heading: SlateSection["heading"]; hits: SlateHit[] }[];
}

export function holdOrder(query: string, date: string, results: SlateResults): HeldOrder {
  return { query, date, sections: results.sections };
}

const shownIn = (sections: readonly SlateSection[]) => sections.flatMap((section) => section.hits);

/**
 * The results for a query, in the held order when there is one for it. On
 * another night each held result keeps the night it was listed for.
 */
export function keptResults(index: SlateIndex, text: string, context: SlateContext, extra: number, held: HeldOrder | null): SlateResults {
  const fresh = searchSlate(index, text, context, extra);
  if (!held || held.query !== text) return fresh;
  const all = matchSlate(index, text, context).ranked.map((entry) => entry.hit);
  const byKey = new Map(all.map((hit) => [hit.key, hit]));
  const moved = held.date !== index.date;
  const sections = held.sections.map(({ heading, hits }) => ({
    heading,
    hits: hits.flatMap((before): SlateHit[] => {
      const now = byKey.get(before.key);
      if (now && now.date === before.date) return [now];
      if (!moved) return [];
      const tonight = before.date === index.date;
      return [before.kind === "player" ? { ...before, tonight, row: null } : { ...before, tonight }];
    }),
  }));
  const kept = new Set(shownIn(sections).map((hit) => hit.key));
  const target = shownIn(fresh.sections).length;
  let room = target - kept.size;
  for (const section of fresh.sections) {
    for (const hit of section.hits) {
      if (room <= 0) break;
      if (kept.has(hit.key)) continue;
      const heading = section.heading === "Top result" ? (hit.kind === "game" ? "Games" : hit.tonight ? "Players" : "Other nights") : section.heading;
      const into = sections.find((entry) => entry.heading === heading);
      if (into) into.hits.push(hit);
      else sections.push({ heading, hits: [hit] });
      kept.add(hit.key);
      room -= 1;
    }
  }
  return { ...fresh, sections: sections.filter((section) => section.hits.length > 0), hidden: all.filter((hit) => !kept.has(hit.key)).length };
}

/** The players among the results, top to bottom. */
export function resultPlayers(results: SlateResults | null): PlayerHit[] {
  return results ? shownIn(results.sections).filter((hit) => hit.kind === "player") : [];
}
