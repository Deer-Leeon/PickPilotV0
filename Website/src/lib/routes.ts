import type { MatchupSample, StatId, StatWindow } from "@/data/types";
import type { StudioTrend } from "@/lib/research/chart";
import type { PropWindow } from "@/lib/research/propWindows";
import type { EdgeStat } from "@/lib/research/studio/scoringEdge";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";

/**
 * Every in-app URL is built here, so a route can be renamed in one place.
 */

export const DEFAULT_LEAGUE = "nba";

/** The path with each set value as a query parameter, in the order given. */
function withQuery(path: string, values: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** Studio Matchup's sections, in page order. */
export const STUDIO_MATCHUP_SECTIONS = ["odds", "court", "lineups", "players", "share", "injuries"] as const;
export type StudioMatchupSection = (typeof STUDIO_MATCHUP_SECTIONS)[number];

export const STUDIO_MATCHUP_SECTION_LABELS: Record<StudioMatchupSection, string> = {
  odds: "Odds",
  court: "Court",
  lineups: "Lineups",
  players: "Players",
  share: "Scoring share",
  injuries: "Injuries",
};

/** True for a section Studio Matchup still draws. */
export function isStudioMatchupSection(value: string): value is StudioMatchupSection {
  return (STUDIO_MATCHUP_SECTIONS as readonly string[]).includes(value);
}

/** Which players a game's lineups show. */
export const ROTATIONS = ["starters", "full"] as const;
export type Rotation = (typeof ROTATIONS)[number];

/** The reader's choices on Studio Matchup. Each one has a default that stays out of the URL. */
export interface StudioMatchupView {
  /** Lineups, and the form Stand Outs follow. */
  window: MatchupSample;
  /** The Players section, on its own. */
  players: MatchupSample;
  /** Scoring share, on its own. */
  share: MatchupSample;
  /** Team efficiency's ranks. Those exist for the last 3, the last 5 and the season. */
  team: StatWindow;
  stat: EdgeStat;
  rotation: Rotation;
  section: StudioMatchupSection;
}

export const STUDIO_MATCHUP_DEFAULTS: StudioMatchupView = {
  window: "season",
  players: "season",
  share: "season",
  team: "season",
  stat: "PTS",
  rotation: "starters",
  section: "odds",
};

/** The tabs under Studio Players' chart. Shot zones is the default. */
export const BROADCAST_PLAYER_TABS = ["log", "zones"] as const;
export type BroadcastPlayerTab = (typeof BROADCAST_PLAYER_TABS)[number];

/** Studio's pages under `/<league>/studio`; Games is the bare path. */
const STUDIO_PAGES = ["matchup", "players", "leaders", "map"] as const;

/**
 * The same Studio page in another league. The game, player and date belong to
 * the league being left, so the page, the color and the season carry over.
 */
export function switchLeagueHref(pathname: string, search: string, leagueId: string): string {
  const [, , design, page] = pathname.split("/");
  const kept = design === "studio" && (STUDIO_PAGES as readonly string[]).includes(page) ? `/${page}` : "";
  const params = new URLSearchParams(search);
  return withQuery(`/${leagueId}/studio${kept}`, {
    palette: params.get("palette") ?? undefined,
    season: params.get("season") === "2025" ? "2025" : undefined,
  });
}

/** 2026 is left out of the URL. 2025 is `season=2025`. */
export function withStudioSeason(href: string, season: SeasonYear = DEFAULT_SEASON): string {
  if (season === DEFAULT_SEASON) return href;
  const [path, query] = href.split("?");
  const params = new URLSearchParams(query ?? "");
  params.set("season", String(season));
  const next = params.toString();
  return next ? `${path}?${next}` : path;
}

/** The views of Studio Players' matchup breakdown. */
export const STUDIO_BREAKDOWNS = ["court", "zones", "shots", "plays", "similar"] as const;
export type StudioBreakdown = (typeof STUDIO_BREAKDOWNS)[number];

/** The reader's choices on Studio Players. A null stat means the player's best market; a null trend, no overlay. */
export interface StudioPlayerView {
  stat: StatId | null;
  window: PropWindow;
  breakdown: StudioBreakdown;
  trend: StudioTrend | null;
}

export const STUDIO_PLAYER_DEFAULTS: StudioPlayerView = { stat: null, window: "l10", breakdown: "court", trend: null };

export const routes = {
  studioGames: (league: string, date?: string) => (date ? `/${league}/studio?date=${date}` : `/${league}/studio`),
  /** The full-page map. Tonight and that date's first game are left out by the page, not here. */
  studioMap: (league: string, date?: string, gameId?: string) => withQuery(`/${league}/studio/map`, { date, game: gameId }),
  studioMatchup: (league: string, gameId?: string, date?: string, view?: Partial<StudioMatchupView>) => {
    const params = new URLSearchParams();
    if (gameId) params.set("game", gameId);
    if (date) params.set("date", date);
    for (const key of ["window", "players", "share", "team", "stat", "rotation"] as const) {
      const value = view?.[key];
      if (value && value !== STUDIO_MATCHUP_DEFAULTS[key]) params.set(key, value);
    }
    // A remembered Team comparison link has nowhere to land, so it opens on Odds.
    if (view?.section && isStudioMatchupSection(view.section) && view.section !== STUDIO_MATCHUP_DEFAULTS.section) {
      params.set("section", view.section);
    }
    const query = params.toString();
    return query ? `/${league}/studio/matchup?${query}` : `/${league}/studio/matchup`;
  },
  studioPlayers: (league: string, playerId?: string, date?: string, gameId?: string, view?: Partial<StudioPlayerView>) => {
    const params = new URLSearchParams();
    if (playerId) params.set("player", playerId);
    if (gameId) params.set("game", gameId);
    if (date) params.set("date", date);
    for (const key of ["stat", "window", "breakdown", "trend"] as const) {
      const value = view?.[key];
      if (value && value !== STUDIO_PLAYER_DEFAULTS[key]) params.set(key, value);
    }
    const query = params.toString();
    return query ? `/${league}/studio/players?${query}` : `/${league}/studio/players`;
  },
  studioLeaders: (league: string, date?: string) =>
    date ? `/${league}/studio/leaders?date=${date}` : `/${league}/studio/leaders`,
};

/**
 * Where a finding about a player or a game links to. The stand-out
 * calculations take one of these, so they link to the slate date in view.
 */
export interface ResearchLinks {
  player: (playerId: string, stat?: StatId) => string;
  game: (gameId: string, section: StudioMatchupSection) => string;
}

/** Studio's pages for the slate date in view. A game link opens the Matchup section it names. */
export function studioLinks(league: string, date?: string, season: SeasonYear = DEFAULT_SEASON): ResearchLinks {
  const stamp = (href: string) => withStudioSeason(href, season);
  return {
    player: (playerId, stat) => stamp(routes.studioPlayers(league, playerId, date, undefined, { stat })),
    game: (gameId, section) => stamp(routes.studioMatchup(league, gameId, date, { section })),
  };
}
