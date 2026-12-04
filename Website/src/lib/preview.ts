import type { StatId } from "@/data/types";
import { BROADCAST_MATCHUP_DEFAULTS, GAME_SECTIONS, STUDIO_MATCHUP_DEFAULTS, routes, type GameSection, type Rotation } from "@/lib/routes";

/**
 * The public sample. Games stays readable on every style. Anything past that
 * page stays on screen, blurred, and cannot be used.
 */
export const isPreview = process.env.NEXT_PUBLIC_PREVIEW === "1";

export const PREVIEW_STYLES = ["classic", "broadcast", "studio"] as const;
export type PreviewStyle = (typeof PREVIEW_STYLES)[number];

/** The three Games pages. A trailing slash still counts. */
export function isPreviewGamesPath(pathname: string): boolean {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length !== 2) return false;
  return parts[1] === "games" || parts[1] === "broadcast" || parts[1] === "studio";
}

/** Which design a path belongs to. Classic is everything outside the other two. */
export function previewStyle(pathname: string): PreviewStyle {
  if (pathname.includes("/broadcast")) return "broadcast";
  if (pathname.includes("/studio")) return "studio";
  return "classic";
}

const STATS: readonly StatId[] = ["PTS", "AST", "REB", "3PM", "PA", "PR", "RA", "PRA", "DD"];

function isSection(value: string | undefined): value is GameSection {
  return GAME_SECTIONS.includes(value as GameSection);
}

function isStat(value: string | null): value is StatId {
  return STATS.includes(value as StatId);
}

type Place =
  | { kind: "games"; map: boolean }
  | { kind: "matchup"; gameId?: string; section: GameSection }
  | { kind: "players"; playerId?: string }
  | { kind: "leaders"; chart: boolean }
  | { kind: "other" };

/** Which page a path is, so a style switch can open the same one. */
function placeOf(parts: readonly string[], sectionQuery: string | null): Place {
  const area = parts[1];
  const third = parts[2];
  const fourth = parts[3];
  if (parts.length === 2 && (area === "games" || area === "broadcast" || area === "studio")) return { kind: "games", map: false };
  if (area === "games" && third && isSection(fourth)) return { kind: "matchup", gameId: third, section: fourth };
  if (area === "broadcast" && third === "matchup") return { kind: "matchup", section: isSection(sectionQuery ?? undefined) ? (sectionQuery as GameSection) : BROADCAST_MATCHUP_DEFAULTS.section };
  if (area === "studio" && third === "matchup") return { kind: "matchup", section: isSection(sectionQuery ?? undefined) ? (sectionQuery as GameSection) : STUDIO_MATCHUP_DEFAULTS.section };
  if (area === "players") return { kind: "players", playerId: third };
  if ((area === "broadcast" || area === "studio") && third === "players") return { kind: "players" };
  if (area === "leaders" || third === "leaders") return { kind: "leaders", chart: false };
  return { kind: "other" };
}

function gamesHref(target: PreviewStyle, league: string, date: string | undefined, game: string | undefined, map: boolean): string {
  if (target === "classic") return routes.games(league, date);
  if (target === "studio") {
    const href = routes.studioGames(league, date);
    return game ? `${href}${href.includes("?") ? "&" : "?"}game=${game}` : href;
  }
  const href = routes.broadcast(league, game, date);
  return map ? `${href}${href.includes("?") ? "&" : "?"}view=map` : href;
}

/**
 * The same page in another style. Games, a matchup, a player and Leaders carry
 * the date, the game, the section and the stat the destination can show. The
 * full map and Leaders' chart stay on Broadcast, since the others have neither.
 * Anything else opens that style's Games page.
 */
export function styleSwitchHref(target: PreviewStyle, pathname: string, search = ""): string {
  const parts = pathname.split("/").filter(Boolean);
  const league = parts[0] ?? "nba";
  const params = new URLSearchParams(search.replace(/^\?/, ""));
  const date = params.get("date") ?? undefined;
  const game = params.get("game") ?? undefined;
  const statValue = params.get("stat");
  const stat = isStat(statValue) ? statValue : undefined;
  const rotation: Rotation | undefined = params.get("rotation") === "full" ? "full" : undefined;
  const place = placeOf(parts, params.get("section"));
  if (place.kind === "games" && parts[1] === "broadcast") place.map = params.get("view") === "map";
  if (place.kind === "leaders") place.chart = parts[1] === "broadcast" && params.get("view") === "chart";
  if (place.kind === "matchup" && !place.gameId) place.gameId = game;
  if (place.kind === "players" && !place.playerId) place.playerId = params.get("player") ?? undefined;

  return keepPalette(destination(), params, target);

  function destination(): string {
    if (place.kind === "games") return gamesHref(target, league, date, game, place.map && target === "broadcast");
    if (place.kind === "matchup") {
      const gameId = place.gameId;
      if (!gameId) return gamesHref(target, league, date, undefined, false);
      if (target === "classic") return routes.game(league, gameId, place.section, { rotation });
      if (target === "broadcast") return routes.broadcastMatchup(league, gameId, date, { section: place.section, rotation });
      return routes.studioMatchup(league, gameId, date, { section: place.section, rotation });
    }
    if (place.kind === "players") {
      const playerId = place.playerId;
      if (target === "classic") return playerId ? routes.player(league, playerId, stat ? { stat } : undefined) : routes.players(league);
      if (target === "broadcast") return routes.broadcastPlayers(league, { playerId, date, gameId: game, stat });
      return routes.studioPlayers(league, playerId, date, game, stat ? { stat } : undefined);
    }
    if (place.kind === "leaders") {
      if (target === "classic") return routes.leaders(league);
      if (target === "studio") return routes.studioLeaders(league, date);
      return routes.broadcastLeaders(league, date, { gameId: game, view: place.chart ? "chart" : undefined });
    }
    return gamesHref(target, league, date, undefined, false);
  }
}

/** A style keeps its own colors when the switch stays inside that style. */
function keepPalette(href: string, params: URLSearchParams, target: PreviewStyle): string {
  const palette = params.get("palette");
  const [path, query] = href.split("?");
  const allowed = target === "studio" ? ["signal", "prism"] : target === "classic" ? ["harbor", "stone"] : target === "broadcast" ? ["relay", "booth"] : [];
  if (!palette || !allowed.includes(palette)) return href;
  const next = new URLSearchParams(query ?? "");
  next.set("palette", palette);
  return `${path}?${next.toString()}`;
}
