import type { Game } from "@/data/types";

/** Networks carried nationally. League Pass is not one of them. */
const NATIONAL_TV = new Set(["TNT", "ESPN", "ABC", "NBC"]);

export const STUDIO_FILTERS = ["all", "national", "close"] as const;
export type StudioFilter = (typeof STUDIO_FILTERS)[number];

export const STUDIO_FILTER_LABELS: Record<StudioFilter, string> = {
  all: "All",
  national: "National TV",
  close: "Close ≤ 3.5",
};

/** College Games filters that combine. All is the empty set. */
export const COLLEGE_SHOWS = ["top25", "lined", "close", "national"] as const;
export type CollegeShow = (typeof COLLEGE_SHOWS)[number];

export const COLLEGE_SHOW_LABELS: Record<CollegeShow, string> = {
  top25: "Top 25",
  lined: "Has a line",
  close: "Close ≤ 3.5",
  national: "National TV",
};

/** A posted home spread of 3.5 points or fewer. A missing line is not close. */
export function isCloseStudioLine(game: Game): boolean {
  const line = game.markets?.spread.home.line ?? null;
  return line !== null && Math.abs(line) <= 3.5;
}

export function isNationalStudioGame(game: Game): boolean {
  return NATIONAL_TV.has(game.network);
}

export function matchesStudioFilter(game: Game, filter: StudioFilter): boolean {
  if (filter === "national") return isNationalStudioGame(game);
  if (filter === "close") return isCloseStudioLine(game);
  return true;
}

/** Either club was in the AP poll published before tip. */
export function isTop25StudioGame(game: Game): boolean {
  return game.away.rank != null || game.home.rank != null;
}

/** A saved spread, moneyline or total. A missing board is not a line. */
export function hasStudioLine(game: Game): boolean {
  return game.markets !== null;
}

export function nightHasClose(games: readonly Game[]): boolean {
  return games.some(isCloseStudioLine);
}

export function nightHasNational(games: readonly Game[]): boolean {
  return games.some(isNationalStudioGame);
}

/** Conferences that play that night, A to Z. A club with no conference is left out. */
export function nightConferences(games: readonly Game[]): string[] {
  const names = new Set<string>();
  for (const game of games) {
    if (game.away.team.conference) names.add(game.away.team.conference);
    if (game.home.team.conference) names.add(game.home.team.conference);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

export function parseCollegeShows(value: string | null): CollegeShow[] {
  if (!value) return [];
  const wanted = new Set(value.split(",").map((part) => part.trim()).filter(Boolean));
  return COLLEGE_SHOWS.filter((show) => wanted.has(show));
}

export function formatCollegeShows(shows: readonly CollegeShow[]): string | null {
  const ordered = COLLEGE_SHOWS.filter((show) => shows.includes(show));
  return ordered.length > 0 ? ordered.join(",") : null;
}

/** The show filters that night can use. Close and National TV stay off when the data is missing. */
export function availableCollegeShows(games: readonly Game[]): CollegeShow[] {
  return COLLEGE_SHOWS.filter((show) => {
    if (show === "close") return nightHasClose(games);
    if (show === "national") return nightHasNational(games);
    return true;
  });
}

/** A game stays when it matches every chosen show filter and the conference, if one is set. */
export function matchesCollegeFilters(game: Game, shows: readonly CollegeShow[], conference: string | null): boolean {
  if (shows.includes("top25") && !isTop25StudioGame(game)) return false;
  if (shows.includes("lined") && !hasStudioLine(game)) return false;
  if (shows.includes("close") && !isCloseStudioLine(game)) return false;
  if (shows.includes("national") && !isNationalStudioGame(game)) return false;
  if (conference && game.away.team.conference !== conference && game.home.team.conference !== conference) return false;
  return true;
}
