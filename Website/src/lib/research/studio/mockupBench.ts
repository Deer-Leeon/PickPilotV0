/** One box-score row for the bench split. A missing minute stays null. */
export interface BenchLine {
  name: string;
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
  starter: boolean | null;
}

export interface BenchShare {
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
}

export interface BenchName {
  name: string;
  min: number | null;
}

import type { Team } from "@/data/types";

/** Starters against the bench for one club in one game. */
export interface BenchSplit {
  startersFrom: "flag" | "minutes" | "tape";
  starters: BenchShare;
  bench: BenchShare;
  names: BenchName[];
}

/** One club's bench split, with the team the drawing needs. */
export interface MockupBenchClub extends BenchSplit {
  team: Team;
  /** AP rank before tip. Omitted or null when the club is unranked or the gallery is NBA. */
  rank?: number | null;
}

/** Both clubs' bench split for one of the five players. */
export interface MockupBench {
  playerId: string;
  away: MockupBenchClub | null;
  home: MockupBenchClub | null;
  side: "away" | "home" | null;
  gameDate: string | null;
}

function played(line: BenchLine): boolean {
  return line.min !== null && line.min > 0;
}

function share(part: number | null, whole: number | null): number | null {
  if (part === null || whole === null || whole === 0) return null;
  return part / whole;
}

function sum(lines: readonly BenchLine[], key: "min" | "pts" | "reb" | "ast"): number | null {
  if (lines.length === 0) return null;
  let total = 0;
  for (const line of lines) {
    const value = line[key];
    if (value === null) return null;
    total += value;
  }
  return total;
}

function shares(group: readonly BenchLine[], club: readonly BenchLine[]): BenchShare {
  return {
    min: share(sum(group, "min"), sum(club, "min")),
    pts: share(sum(group, "pts"), sum(club, "pts")),
    reb: share(sum(group, "reb"), sum(club, "reb")),
    ast: share(sum(group, "ast"), sum(club, "ast")),
  };
}

/**
 * Starters are the feed's starter flag when any row saved one.
 * Otherwise the five with the most minutes. A missing minute stays blank
 * and cannot enter that five.
 */
export function benchSplit(lines: readonly BenchLine[]): BenchSplit | null {
  const club = lines.filter(played);
  if (club.length === 0) return null;
  const flagged = lines.some((line) => line.starter === true);
  const starters = flagged
    ? club.filter((line) => line.starter === true)
    : [...club].sort((a, b) => (b.min ?? -1) - (a.min ?? -1) || a.name.localeCompare(b.name)).slice(0, 5);
  const starterNames = new Set(starters.map((line) => line.name));
  const bench = club.filter((line) => !starterNames.has(line.name));
  return {
    startersFrom: flagged ? "flag" : "minutes",
    starters: shares(starters, club),
    bench: shares(bench, club),
    names: [...bench]
      .sort((a, b) => (b.min ?? -1) - (a.min ?? -1) || a.name.localeCompare(b.name))
      .map((line) => ({ name: line.name, min: line.min })),
  };
}

/** "62%" from a 0-1 share. Null stays blank. */
export function formatShare(value: number | null): string | null {
  if (value === null) return null;
  return `${Math.round(value * 100)}%`;
}
