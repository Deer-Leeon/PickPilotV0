import type { MatchupSample, StatId, StatWindow } from "@/data/types";
import type { StudioTrend } from "@/lib/research/chart";
import type { SampleWindow } from "@/lib/research/sample";
import type { EdgeStat } from "@/lib/research/studio/scoringEdge";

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

/** A game's parts in reading order: Classic's tabs and Broadcast Matchup's sections. */
export const GAME_SECTIONS = ["odds", "lineups", "injuries", "comparison"] as const;
export type GameSection = (typeof GAME_SECTIONS)[number];

/** Studio Matchup's sections, in page order. Team comparison stays on Classic and Broadcast. */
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

export const GAME_SECTION_LABELS: Record<GameSection, string> = {
  odds: "Odds",
  lineups: "Lineups",
  injuries: "Injuries",
  comparison: "Team comparison",
};

/** Which players a game's lineups show. */
export const ROTATIONS = ["starters", "full"] as const;
export type Rotation = (typeof ROTATIONS)[number];

/** The choices of the Starters / Full rotation switch. */
export const ROTATION_OPTIONS: readonly { value: Rotation; label: string }[] = [
  { value: "starters", label: "Starters" },
  { value: "full", label: "Full rotation" },
];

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

/** The reader's choices on Broadcast Matchup. A new matchup opens on Lineups, starters only. */
export interface BroadcastMatchupView {
  section: GameSection;
  rotation: Rotation;
}

export const BROADCAST_MATCHUP_DEFAULTS: BroadcastMatchupView = { section: "lineups", rotation: "starters" };

/** The tabs under Broadcast Players' chart. Shot zones is the default. */
export const BROADCAST_PLAYER_TABS = ["log", "zones"] as const;
export type BroadcastPlayerTab = (typeof BROADCAST_PLAYER_TABS)[number];

/** Broadcast Leaders' views: the ranked table, or the chart that plots every prop on the slate. */
export const BROADCAST_LEADERS_VIEWS = ["table", "chart"] as const;
export type BroadcastLeadersView = (typeof BROADCAST_LEADERS_VIEWS)[number];

/**
 * Where an old Broadcast Players link with `?view=` now goes: Court Lab is the
 * Shot zones tab, and Edge Radar is Leaders' Chart view. Null when the link
 * needs no change.
 */
export function legacyPropsRedirect(league: string, query: Record<string, string | string[] | undefined>): string | null {
  const view = query.view;
  if (view !== "court" && view !== "radar") return null;
  const read = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : undefined);
  if (view === "radar") {
    const game = read("game");
    return routes.broadcastLeaders(league, read("date"), { gameId: game && game !== "all" ? game : undefined, view: "chart" });
  }
  const params = new URLSearchParams();
  // The old `?stat` was the roster's category, which is `?cat` now.
  for (const [key, value] of Object.entries(query)) if (key !== "view" && typeof value === "string") params.set(key === "stat" ? "cat" : key, value);
  params.set("tab", "zones");
  return `/${league}/broadcast/players?${params.toString()}`;
}

/** Studio's pages under `/<league>/studio`; Games is the bare path. */
const STUDIO_PAGES = ["matchup", "players", "leaders", "map"] as const;

/**
 * The same Studio page in another league. The game, player and date belong to
 * the league being left, so only the page and the color (`palette`) carry over.
 */
export function switchLeagueHref(pathname: string, search: string, leagueId: string): string {
  const [, , design, page] = pathname.split("/");
  const kept = design === "studio" && (STUDIO_PAGES as readonly string[]).includes(page) ? `/${page}` : "";
  return withQuery(`/${leagueId}/studio${kept}`, { palette: new URLSearchParams(search).get("palette") ?? undefined });
}

/** The views of Studio Players' matchup breakdown. */
export const STUDIO_BREAKDOWNS = ["court", "zones", "shots", "plays", "similar"] as const;
export type StudioBreakdown = (typeof STUDIO_BREAKDOWNS)[number];

/** The reader's choices on Studio Players. A null stat means the player's best market; a null trend, no overlay. */
export interface StudioPlayerView {
  stat: StatId | null;
  window: SampleWindow;
  breakdown: StudioBreakdown;
  trend: StudioTrend | null;
}

export const STUDIO_PLAYER_DEFAULTS: StudioPlayerView = { stat: null, window: "l10", breakdown: "court", trend: null };

export const routes = {
  games: (league: string, date?: string) => (date ? `/${league}/games?date=${date}` : `/${league}/games`),
  broadcast: (league: string, gameId?: string, date?: string) => withQuery(`/${league}/broadcast`, { game: gameId, date }),
  broadcastMatchup: (league: string, gameId?: string, date?: string, view?: Partial<BroadcastMatchupView>) =>
    withQuery(`/${league}/broadcast/matchup`, {
      game: gameId,
      date,
      section: view?.section === BROADCAST_MATCHUP_DEFAULTS.section ? undefined : view?.section,
      rotation: view?.rotation === BROADCAST_MATCHUP_DEFAULTS.rotation ? undefined : view?.rotation,
    }),
  broadcastPlayers: (league: string, options?: { playerId?: string; date?: string; gameId?: string; stat?: StatId; tab?: BroadcastPlayerTab }) =>
    withQuery(`/${league}/broadcast/players`, {
      player: options?.playerId,
      game: options?.gameId,
      date: options?.date,
      stat: options?.stat,
      tab: options?.tab === "zones" ? undefined : options?.tab,
    }),
  broadcastLeaders: (league: string, date?: string, options?: { gameId?: string; view?: BroadcastLeadersView }) =>
    withQuery(`/${league}/broadcast/leaders`, { date, game: options?.gameId, view: options?.view === "table" ? undefined : options?.view }),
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
  game: (league: string, gameId: string, section: GameSection = "odds", options?: { rotation?: Rotation }) =>
    options?.rotation === "full" ? `/${league}/games/${gameId}/${section}?rotation=full` : `/${league}/games/${gameId}/${section}`,
  players: (league: string) => `/${league}/players`,
  player: (league: string, playerId: string, options?: { stat?: StatId }) =>
    options?.stat
      ? `/${league}/players/${playerId}?stat=${encodeURIComponent(options.stat)}`
      : `/${league}/players/${playerId}`,
  leaders: (league: string) => `/${league}/leaders`,
};

/**
 * Where a finding about a player or a game links to. Shared calculations
 * (the stand-outs) take one of these, so each design links into its own pages.
 */
export interface ResearchLinks {
  player: (playerId: string, stat?: StatId) => string;
  game: (gameId: string, section: GameSection) => string;
}

/** The original app's player and game pages. */
export function classicLinks(league: string): ResearchLinks {
  return {
    player: (playerId, stat) => routes.player(league, playerId, stat ? { stat } : undefined),
    game: (gameId, section) => routes.game(league, gameId, section),
  };
}

/** Studio's pages for the slate date in view. A game tab opens the Matchup section of the same name. Team comparison opens on Odds. */
export function studioLinks(league: string, date?: string): ResearchLinks {
  return {
    player: (playerId, stat) => routes.studioPlayers(league, playerId, date, undefined, { stat }),
    game: (gameId, section) => routes.studioMatchup(league, gameId, date, { section: isStudioMatchupSection(section) ? section : undefined }),
  };
}

/** Broadcast's pages for the slate date in view. A player link charts the stat it names. */
export function broadcastLinks(league: string, date?: string): ResearchLinks {
  return {
    player: (playerId, stat) => routes.broadcastPlayers(league, { playerId, date, stat }),
    game: (gameId, section) => routes.broadcastMatchup(league, gameId, date, { section }),
  };
}
