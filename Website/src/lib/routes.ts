import type { BenchSample, ComparisonWindow, GameStatus, MatchupSample, StatId, StatWindow } from "@/data/types";
import { firstMockupWidget, type MockupGroup, type MockupWidgetId } from "@/features/studio/mockups/catalog";
import type { StudioTrend } from "@/lib/research/chart";
import type { PropWindow } from "@/lib/research/propWindows";
import type { EdgeStat } from "@/lib/research/studio/scoringEdge";
import type { DistStat } from "@/lib/research/studio/collegeDist";
import type { ShareStat } from "@/lib/research/studio/scoringShare";
import type { ComparisonView } from "@/lib/research/studio/teamLines";
import { TEAM_RESULT_DEFAULT_MARKET, type TeamResultMarket } from "@/lib/research/team/teamLog";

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

/** NBA Studio Matchup's Pre-game sections, in page order. */
export const NBA_MATCHUP_SECTIONS = ["odds", "court", "lineups", "players", "share", "bench", "injuries"] as const;

/** College Studio Matchup's Pre-game sections, in page order. */
export const CBB_MATCHUP_SECTIONS = ["odds", "top25", "splits", "lineups", "share", "bench"] as const;

/** Every Matchup section either league can draw. */
export const STUDIO_MATCHUP_SECTIONS = ["odds", "court", "lineups", "players", "share", "top25", "splits", "bench", "injuries", "game"] as const;
export type StudioMatchupSection = (typeof STUDIO_MATCHUP_SECTIONS)[number];

export const STUDIO_MATCHUP_SECTION_LABELS: Record<StudioMatchupSection, string> = {
  odds: "Odds",
  court: "Court",
  lineups: "Lineups",
  players: "Players",
  share: "Scoring share",
  top25: "Top 25",
  splits: "Venue splits",
  bench: "Bench",
  injuries: "Injuries",
  game: "Game",
};

/** True when this league's Matchup page draws a Game card for the opened game. */
export function matchupHasGame(leagueId: string, status: GameStatus): boolean {
  if (leagueId === "cbb") return status === "final";
  return status === "live" || status === "final";
}

/** The parent tabs Matchup may show, following the game. */
export const MATCHUP_PARENTS = ["pre", "live", "post"] as const;
export type MatchupParent = (typeof MATCHUP_PARENTS)[number];

export const MATCHUP_PARENT_LABELS: Record<MatchupParent, string> = {
  pre: "Pre-game",
  live: "Live",
  post: "Post-game",
};

/** Pre-game before tip, Pre-game and Live while an NBA game is on, Post-game when it is over. College has no live Game card. */
export function matchupParentsFor(leagueId: string, status: GameStatus): readonly MatchupParent[] {
  if (status === "final") return ["post"];
  if (leagueId !== "cbb" && status === "live") return ["pre", "live"];
  return ["pre"];
}

/** The Pre-game sections this league draws. */
export function matchupSectionsFor(leagueId: string): readonly StudioMatchupSection[] {
  return leagueId === "cbb" ? CBB_MATCHUP_SECTIONS : NBA_MATCHUP_SECTIONS;
}

/** The sections on one parent. Live and Post-game are the Game card. */
export function matchupSectionsForParent(leagueId: string, status: GameStatus, parent: MatchupParent): readonly StudioMatchupSection[] {
  if (parent === "pre") return matchupSectionsFor(leagueId);
  return matchupHasGame(leagueId, status) ? ["game"] : [];
}

/** The section a Matchup page opens when the URL names none. */
export function matchupDefaultSection(leagueId: string, status: GameStatus): StudioMatchupSection {
  if (status === "final") return "game";
  if (leagueId !== "cbb" && status === "live") return "game";
  return "odds";
}

/** The parent a section belongs to on this game. A section the page no longer draws falls back to the open parent. */
export function matchupParentFor(leagueId: string, status: GameStatus, section: StudioMatchupSection): MatchupParent {
  const parents = matchupParentsFor(leagueId, status);
  if (section === "game") {
    if (parents.includes("live")) return "live";
    if (parents.includes("post")) return "post";
  }
  return parents.includes("pre") ? "pre" : parents[0]!;
}

/** True when an open NBA Matchup should leave Pre-game and open Live because the game just tipped. */
export function matchupOpensLiveAtTip(leagueId: string, previous: GameStatus, next: GameStatus): boolean {
  return leagueId !== "cbb" && previous === "scheduled" && next === "live";
}

/** The section the page actually opens, so an old Odds link on a final lands on Post-game. */
export function matchupSectionShown(leagueId: string, status: GameStatus, requested: StudioMatchupSection | null | undefined): StudioMatchupSection {
  const fallback = matchupDefaultSection(leagueId, status);
  if (!requested) return fallback;
  const parent = matchupParentFor(leagueId, status, requested);
  return matchupSectionsForParent(leagueId, status, parent).includes(requested) ? requested : fallback;
}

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
  /** The stat Scoring share splits: points, rebounds, assists or threes. College also takes attempts. */
  dist: ShareStat | DistStat;
  /** Bench's sample: the last 10 games or the season. */
  bench: BenchSample;
  /** Team comparison's sample: the last 3, 5, 10 or 20 games, this season, or last season. */
  team: ComparisonWindow;
  /** Team comparison's view: the radar with ranks, or one offense against the other defense. */
  compare: ComparisonView;
  /** The club whose offense Lines puts first. */
  attack: "away" | "home";
  stat: EdgeStat;
  rotation: Rotation;
  section: StudioMatchupSection;
}

export const STUDIO_MATCHUP_DEFAULTS: StudioMatchupView = {
  window: "season",
  players: "season",
  share: "season",
  dist: "pts",
  bench: "season",
  team: "season",
  compare: "radar",
  attack: "away",
  stat: "PTS",
  rotation: "starters",
  section: "odds",
};

/** The tabs under Studio Players' chart. Shot zones is the default. */
export const BROADCAST_PLAYER_TABS = ["log", "zones"] as const;
export type BroadcastPlayerTab = (typeof BROADCAST_PLAYER_TABS)[number];

/** Studio's pages under `/<league>/studio`; Games is the bare path. */
const STUDIO_PAGES = ["matchup", "players", "leaders", "map", "team"] as const;

/**
 * The same Studio page in another league. The game, player and date belong to
 * the league being left, so the page and the color carry over.
 */
export function switchLeagueHref(pathname: string, search: string, leagueId: string): string {
  const [, , design, page] = pathname.split("/");
  const kept = design === "studio" && (STUDIO_PAGES as readonly string[]).includes(page) ? `/${page}` : "";
  const params = new URLSearchParams(search);
  return withQuery(`/${leagueId}/studio${kept}`, {
    palette: params.get("palette") ?? undefined,
  });
}

/** Drops `season` from a link. The slate is 2026-27, so a link never carries one. */
export function withStudioSeason(href: string): string {
  const [path, query] = href.split("?");
  if (!query) return href;
  const params = new URLSearchParams(query);
  if (!params.has("season")) return href;
  params.delete("season");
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
  /** Serialized chart filters. Null is the plain last 10, and stays out of the URL. */
  filters: string | null;
}

export const STUDIO_PLAYER_DEFAULTS: StudioPlayerView = { stat: null, window: "l10", breakdown: "court", trend: null, filters: null };

/** College Players' sample. Last 10 stays out of the URL. */
export const STUDIO_COLLEGE_PLAYER_WINDOWS = ["l5", "l10", "season"] as const;
export const STUDIO_COLLEGE_PLAYER_DEFAULTS = { window: "l10" } as const;

/** A lined college player uses the NBA chart windows, without 2025. Last 10 stays out of the URL. */
export const STUDIO_COLLEGE_LINED_WINDOWS = ["l5", "l10", "season", "h2h"] as const;

/** `?game=all` on Players: every game in the column is collapsed while a player stays open. Game ids always hold a hyphen. */
export const PLAYERS_ALL_GAMES = "all";

/** `?only=1` on Players: the column lists only the expanded game. */
export const PLAYERS_ONLY = "1";

/** The stat the Players column shows when `?cat=` names none, and the board when `?cats=` names none. */
export const PLAYERS_DEFAULT_STAT = "PTS" satisfies StatId;

/** The Players board's choices that stay out of the URL. Empty games is the whole night, empty search is none, and line is the biggest line first. */
export const PLAYERS_BOARD_DEFAULTS = { games: "", cats: PLAYERS_DEFAULT_STAT, sample: "l10", find: "", sort: "line" } as const;

/** Choices the Players address leaves out. `window` is kept as written, since the chart writes `l10` only where it is not the default. */
const PLAYERS_OMIT: Record<string, string> = {
  ...PLAYERS_BOARD_DEFAULTS,
  cat: PLAYERS_DEFAULT_STAT,
  breakdown: "court",
  tab: "zones",
};

/** The reader's choices on the team page. Win, this season, and the season ranks stay out of the URL. */
export interface StudioTeamView {
  market: TeamResultMarket;
  window: MatchupSample;
  ranks: StatWindow;
}

export const STUDIO_TEAM_DEFAULTS: StudioTeamView = { market: TEAM_RESULT_DEFAULT_MARKET, window: "season", ranks: "season" };

/** College Games filters. All and no conference stay out of the URL. */
export const STUDIO_GAMES_DEFAULTS = { show: null, conf: null } as const;

export const routes = {
  studioGames: (league: string, date?: string, view?: { show?: string | null; conf?: string | null }) => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (view?.show && view.show !== STUDIO_GAMES_DEFAULTS.show) params.set("show", view.show);
    if (view?.conf && view.conf !== STUDIO_GAMES_DEFAULTS.conf) params.set("conf", view.conf);
    const query = params.toString();
    return query ? `/${league}/studio?${query}` : `/${league}/studio`;
  },
  /** The full-page map. Tonight and that date's first game are left out by the page, not here. */
  studioMap: (league: string, date?: string, gameId?: string) => withQuery(`/${league}/studio/map`, { date, game: gameId }),
  studioMatchup: (league: string, gameId?: string, date?: string, view?: Partial<StudioMatchupView> & { status?: GameStatus }) => {
    const params = new URLSearchParams();
    if (gameId) params.set("game", gameId);
    if (date) params.set("date", date);
    for (const key of ["window", "players", "share", "dist", "bench", "team", "compare", "attack", "stat", "rotation"] as const) {
      const value = view?.[key];
      if (value && value !== STUDIO_MATCHUP_DEFAULTS[key]) params.set(key, value);
    }
    // Defaults stay out of the URL: Odds before tip, Game on a live NBA game or a final.
    const requested = view?.section && isStudioMatchupSection(view.section) ? view.section : undefined;
    const section = view?.status ? matchupSectionShown(league, view.status, requested ?? null) : requested;
    const fallback = view?.status ? matchupDefaultSection(league, view.status) : STUDIO_MATCHUP_DEFAULTS.section;
    if (section && section !== fallback) params.set("section", section);
    const query = params.toString();
    return query ? `/${league}/studio/matchup?${query}` : `/${league}/studio/matchup`;
  },
  /** The same Players address, with the night swapped. The page's default night is left out. */
  studioPlayersOn: (league: string, query: Record<string, string | string[] | undefined>, date?: string) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (key === "date" || typeof value !== "string" || value.length === 0) continue;
      params.set(key, value);
    }
    if (date) params.set("date", date);
    const text = params.toString();
    return text ? `/${league}/studio/players?${text}` : `/${league}/studio/players`;
  },
  /**
   * Players, keeping the address and applying `patch`. A default (biggest line
   * first, points, the plain last 10 on the board) is left out, and so is an empty value.
   */
  studioPlayersBoard: (league: string, current: Record<string, string | null | undefined>, patch: Record<string, string | null>) => {
    const merged: Record<string, string | null | undefined> = { ...current, ...patch };
    const params = new URLSearchParams();
    for (const key of ["player", "game", "only", "date", "q", "games", "cats", "sample", "find", "sort", "cat", "stat", "line", "window", "breakdown", "trend", "filters", "tab"] as const) {
      const value = merged[key];
      if (!value || value === PLAYERS_OMIT[key]) continue;
      params.set(key, value);
    }
    const query = params.toString();
    return query ? `/${league}/studio/players?${query}` : `/${league}/studio/players`;
  },
  studioPlayers: (league: string, playerId?: string, date?: string, gameId?: string, view?: Partial<StudioPlayerView>) => {
    const params = new URLSearchParams();
    if (playerId) params.set("player", playerId);
    if (gameId) params.set("game", gameId);
    if (date) params.set("date", date);
    for (const key of ["stat", "window", "breakdown", "trend", "filters"] as const) {
      const value = view?.[key];
      if (value && value !== STUDIO_PLAYER_DEFAULTS[key]) params.set(key, value);
    }
    const query = params.toString();
    return query ? `/${league}/studio/players?${query}` : `/${league}/studio/players`;
  },
  /**
   * Leaders for one night. All games, the last ten, every market and every grade
   * stay out of the address.
   */
  studioLeaders: (league: string, date?: string, view?: { game?: string; window?: string; market?: string; grade?: string }) =>
    withQuery(`/${league}/studio/leaders`, {
      date,
      game: view?.game || undefined,
      window: view?.window && view.window !== "l10" ? view.window : undefined,
      market: view?.market && view.market !== "ALL" ? view.market : undefined,
      grade: view?.grade === "A" ? "A" : undefined,
    }),
  /**
   * The local mockups gallery. Pregame, each group's first widget, the first
   * player, points, the last play, and Him are left out. The page itself is served
   * only on the local workbench. The caller leaves `player` off for the first of the five.
   */
  studioMockups: (
    league: string,
    view?: { group?: MockupGroup; widget?: MockupWidgetId; player?: string; dist?: "reb" | "ast" | "fg3"; play?: number; shots?: "both" | "away" | "home" | "makes"; result?: "makes" | "misses" },
  ) => {
    const group = view?.group;
    const widget = view?.widget;
    const first = firstMockupWidget(group ?? "pregame");
    return withQuery(`/${league}/studio/mockups`, {
      group: group && group !== "pregame" ? group : undefined,
      widget: widget && widget !== first ? widget : undefined,
      player: view?.player,
      dist: view?.dist,
      play: view?.play !== undefined ? String(view.play) : undefined,
      shots: view?.shots,
      result: view?.result,
    });
  },
  /** One club. The team id is required. Win, this season and the season ranks are left out. */
  studioTeam: (league: string, teamId: string, view?: Partial<StudioTeamView> & { date?: string }) => {
    const params = new URLSearchParams();
    params.set("team", teamId);
    if (view?.date) params.set("date", view.date);
    if (view?.market && view.market !== STUDIO_TEAM_DEFAULTS.market) params.set("market", view.market);
    if (view?.window && view.window !== STUDIO_TEAM_DEFAULTS.window) params.set("window", view.window);
    if (view?.ranks && view.ranks !== STUDIO_TEAM_DEFAULTS.ranks) params.set("ranks", view.ranks);
    const query = params.toString();
    return `/${league}/studio/team?${query}`;
  },
};

/**
 * Addresses the open page reads data from. A night's `version` is its file
 * name, so an answer never changes and the browser can keep it.
 */
export const dataRoutes = {
  revision: (league: string) => `/api/${league}/revision`,
  search: (league: string, revision: number) => `/api/${league}/search?v=${revision}`,
  night: (league: string, date: string, version: string) => `/api/${league}/nights/${date}/${version}`,
  player: (league: string, date: string, version: string, playerId: string) => `/api/${league}/nights/${date}/${version}/${encodeURIComponent(playerId)}`,
  liveMatchup: (date: string, gameId: string) => `/api/nba/live/matchup?date=${encodeURIComponent(date)}&game=${encodeURIComponent(gameId)}`,
};

/**
 * Where a finding about a player or a game links to. The stand-out
 * calculations take one of these, so they link to the slate date in view.
 */
export interface ResearchLinks {
  /** `keep` is the rest of the address the link carries along. */
  player: (playerId: string, stat?: StatId, keep?: Record<string, string | null | undefined>) => string;
  game: (gameId: string, section: StudioMatchupSection, status?: GameStatus) => string;
}

/** Studio's pages for the slate date in view. A game link opens the Matchup section it names. Player links can keep the night when Matchup leaves tonight out. */
export function studioLinks(league: string, date?: string, playerDate: string | undefined = date): ResearchLinks {
  const stamp = (href: string) => withStudioSeason(href);
  return {
    player: (playerId, stat, keep) =>
      stamp(keep ? routes.studioPlayersBoard(league, keep, { player: playerId, date: playerDate ?? null, stat: stat ?? null, line: null }) : routes.studioPlayers(league, playerId, playerDate, undefined, { stat })),
    game: (gameId, section, status) => stamp(routes.studioMatchup(league, gameId, date, { section, status })),
  };
}
