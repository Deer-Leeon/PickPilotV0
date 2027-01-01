import type { StatId, Team } from "@/data/types";
import { INJURY_TONES, orderUnlined, type InjuryMark, type InjuryTone } from "../injuryMark";
import { rowForStat, type BoardRow } from "./playerBoard";

/** One club's players under an expanded game. */
export interface RosterGroup {
  team: Team;
  /** Listed at once, biggest line first. */
  shown: BoardRow[];
  /** Players without a line for the stat, folded under the rest, those out last. Empty when nobody on the club has one. */
  folded: BoardRow[];
}

/** A game's players on one stat, away club first. A club with nobody listed is left out. */
export function columnRoster(rows: readonly BoardRow[], game: { id: string; away: { team: Team }; home: { team: Team } }, stat: StatId): RosterGroup[] {
  const mine = rows.filter((row) => row.gameId === game.id).map((row) => rowForStat(row, stat));
  return [game.away.team, game.home.team].flatMap((team) => {
    const side = mine.filter((row) => row.teamAbbr === team.abbr);
    if (side.length === 0) return [];
    const lined = side.filter((row) => row.line !== null).sort((a, b) => b.line! - a.line!);
    const unlined = orderUnlined(side.filter((row) => row.line === null));
    return [lined.length === 0 ? { team, shown: unlined, folded: [] } : { team, shown: lined, folded: unlined }];
  });
}

/** Whether a club's folded players are out. The open player's group opens by itself until the reader says otherwise. */
export function isUnfolded(group: RosterGroup, chosen: Readonly<Record<string, boolean>>, selectedId: string | null): boolean {
  return chosen[group.team.id] ?? group.folded.some((row) => row.id === selectedId);
}

/** The players on screen, top to bottom. */
export function rosterOrder(groups: readonly RosterGroup[], chosen: Readonly<Record<string, boolean>>, selectedId: string | null): string[] {
  return groups.flatMap((group) => [...group.shown, ...(isUnfolded(group, chosen, selectedId) ? group.folded : [])].map((row) => row.id));
}

/** "+3 players without lines" */
export function foldedLabel(count: number): string {
  return `+${count} ${count === 1 ? "player" : "players"} without ${count === 1 ? "a line" : "lines"}`;
}

/** The marked players of one tone a fold holds. */
export interface FoldedMarks {
  count: number;
  tone: InjuryTone;
  /** "2 questionable, 1 doubtful" */
  spoken: string;
}

/** Counts the marked players among folded ones, each once, one count per tone. Empty when none is marked. */
export function foldedMarks(rows: readonly Pick<BoardRow, "id" | "injury">[]): FoldedMarks[] {
  const marks = new Map<string, InjuryMark>();
  for (const row of rows) if (row.injury) marks.set(row.id, row.injury);
  const all = [...marks.values()];
  return INJURY_TONES.flatMap((tone) => {
    const mine = all.filter((mark) => mark.tone === tone);
    if (mine.length === 0) return [];
    const counts = new Map<string, number>();
    for (const mark of mine) counts.set(mark.label, (counts.get(mark.label) ?? 0) + 1);
    return [{ count: mine.length, tone, spoken: [...counts].map(([label, count]) => `${count} ${label.toLowerCase()}`).join(", ") }];
  });
}
