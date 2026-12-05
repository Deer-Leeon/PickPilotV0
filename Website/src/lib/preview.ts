import type { StatId } from "@/data/types";
import { BROADCAST_MATCHUP_DEFAULTS, GAME_SECTIONS, isStudioMatchupSection, routes, type GameSection, type Rotation } from "@/lib/routes";

/**
 * The public sample. Games stays readable on every style. Anything past that
 * page stays on screen, blurred, and cannot be used.
 */
export const isPreview = process.env.NEXT_PUBLIC_PREVIEW === "1";

export const PREVIEW_STYLES = ["classic", "broadcast", "studio"] as const;
export type PreviewStyle = (typeof PREVIEW_STYLES)[number];

/** The Games pages, plus Studio's full map. A trailing slash still counts. */
export function isPreviewGamesPath(pathname: string): boolean {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[1] === "studio" && parts[2] === "map") return true;
  if (parts.length !== 2) return false;
  return parts[1] === "games" || parts[1] === "broadcast" || parts[1] === "studio";
}

/**
 * Which design a path belongs to. The full map counts as Broadcast.
 * Classic is everything outside Studio and Broadcast.
 */
export function previewStyle(pathname: string): PreviewStyle {
  if (pathname.includes("/studio/map") || pathname.includes("/broadcast")) return "broadcast";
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
  | { kind: "games" }
  | { kind: "map" }
  | { kind: "matchup"; gameId?: string; section: GameSection }
  | { kind: "players"; playerId?: string }
  | { kind: "leaders" }
  | { kind: "other" };

/** Which page a path is, so Studio can stay on it. Broadcast always opens the map. */
function placeOf(parts: readonly string[], sectionQuery: string | null): Place {
  const area = parts[1];
  const third = parts[2];
  const fourth = parts[3];
  if (area === "studio" && third === "map") return { kind: "map" };
  if (parts.length === 2 && (area === "games" || area === "broadcast" || area === "studio")) return { kind: "games" };
  if (area === "games" && third && isSection(fourth)) return { kind: "matchup", gameId: third, section: fourth };
  if (area === "broadcast" && third === "matchup") return { kind: "matchup", section: isSection(sectionQuery ?? undefined) ? (sectionQuery as GameSection) : BROADCAST_MATCHUP_DEFAULTS.section };
  if (area === "studio" && third === "matchup") {
    const section = sectionQuery ?? undefined;
    return { kind: "matchup", section: isSection(section) ? section : "odds" };
  }
  if (area === "players") return { kind: "players", playerId: third };
  if ((area === "broadcast" || area === "studio") && third === "players") return { kind: "players" };
  if (area === "leaders" || third === "leaders") return { kind: "leaders" };
  return { kind: "other" };
}

function gamesHref(target: PreviewStyle, league: string, date: string | undefined, game: string | undefined): string {
  if (target === "classic") return routes.games(league, date);
  const href = routes.studioGames(league, date);
  return game ? `${href}${href.includes("?") ? "&" : "?"}game=${game}` : href;
}

/**
 * Studio stays on the same page. Broadcast always opens the full map, keeping
 * the night and the game in front. Classic still resolves for a direct call.
 * Harbor carries onto Studio and the map. Anything else opens that style's Games page.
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
  if (place.kind === "matchup" && !place.gameId) place.gameId = game;
  if (place.kind === "players" && !place.playerId) place.playerId = params.get("player") ?? undefined;

  return keepPalette(destination(), params, target);

  function destination(): string {
    const slateGame = place.kind === "matchup" ? place.gameId : game;
    if (target === "broadcast") return routes.studioMap(league, date, slateGame);
    if (place.kind === "map") return gamesHref(target, league, date, game);
    if (place.kind === "games") return gamesHref(target, league, date, game);
    if (place.kind === "matchup") {
      const gameId = place.gameId;
      if (!gameId) return gamesHref(target, league, date, undefined);
      if (target === "classic") return routes.game(league, gameId, place.section, { rotation });
      return routes.studioMatchup(league, gameId, date, { section: isStudioMatchupSection(place.section) ? place.section : undefined, rotation });
    }
    if (place.kind === "players") {
      const playerId = place.playerId;
      if (target === "classic") return playerId ? routes.player(league, playerId, stat ? { stat } : undefined) : routes.players(league);
      return routes.studioPlayers(league, playerId, date, game, stat ? { stat } : undefined);
    }
    if (place.kind === "leaders") {
      if (target === "classic") return routes.leaders(league);
      return routes.studioLeaders(league, date);
    }
    return gamesHref(target, league, date, undefined);
  }
}

/** Harbor stays on Studio and the map. Classic keeps Harbor and Stone. */
function keepPalette(href: string, params: URLSearchParams, target: PreviewStyle): string {
  const palette = params.get("palette");
  const [path, query] = href.split("?");
  const allowed = target === "classic" ? ["harbor", "stone"] : ["harbor"];
  if (!palette || !allowed.includes(palette)) return href;
  const next = new URLSearchParams(query ?? "");
  next.set("palette", palette);
  return `${path}?${next.toString()}`;
}
