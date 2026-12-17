import type { StatId } from "@/data/types";
import { isStudioMatchupSection, routes, type Rotation } from "@/lib/routes";

/** Studio's pages, and Broadcast: the full map. */
export const PREVIEW_STYLES = ["broadcast", "studio"] as const;
export type PreviewStyle = (typeof PREVIEW_STYLES)[number];

/** Which style a path belongs to. The full map is Broadcast. */
export function previewStyle(pathname: string): PreviewStyle {
  return pathname.includes("/studio/map") ? "broadcast" : "studio";
}

const STATS: readonly StatId[] = ["PTS", "AST", "REB", "3PM", "PA", "PR", "RA", "PRA", "DD"];

function isStat(value: string | null): value is StatId {
  return STATS.includes(value as StatId);
}

type Place = "games" | "map" | "matchup" | "players" | "leaders" | "team" | "other";

/** Which Studio page a path is, so the switch can stay on it. */
function placeOf(parts: readonly string[]): Place {
  if (parts[1] !== "studio") return "other";
  if (parts.length === 2) return "games";
  const page = parts[2];
  return page === "map" || page === "matchup" || page === "players" || page === "leaders" || page === "team" ? page : "other";
}

function gamesHref(league: string, date: string | undefined, game: string | undefined): string {
  const href = routes.studioGames(league, date);
  return game ? `${href}${href.includes("?") ? "&" : "?"}game=${game}` : href;
}

/**
 * Studio stays on the same page. Broadcast always opens the full map, keeping
 * the night and the game in front. Harbor carries over both ways. Anything
 * else opens Studio's Games page.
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
  const place = placeOf(parts);

  return keepPalette(destination(), params);

  function destination(): string {
    if (target === "broadcast") return routes.studioMap(league, date, game);
    if (place === "games" || place === "map") return gamesHref(league, date, game);
    if (place === "matchup") {
      if (!game) return gamesHref(league, date, undefined);
      const section = params.get("section") ?? "";
      return routes.studioMatchup(league, game, date, { section: isStudioMatchupSection(section) ? section : undefined, rotation });
    }
    if (place === "players") return routes.studioPlayers(league, params.get("player") ?? undefined, date, game, stat ? { stat } : undefined);
    if (place === "leaders") return routes.studioLeaders(league, date);
    if (place === "team") {
      const team = params.get("team");
      if (!team) return gamesHref(league, date, undefined);
      const market = params.get("market");
      const window = params.get("window");
      const ranks = params.get("ranks");
      return routes.studioTeam(league, team, {
        date,
        market: market === "spread" || market === "total" ? market : undefined,
        window: window === "l5" || window === "l10" || window === "l20" || window === "prior" || window === "h2h" ? window : undefined,
        ranks: ranks === "l3" || ranks === "l5" ? ranks : undefined,
      });
    }
    return gamesHref(league, date, undefined);
  }
}

/** Harbor stays on Studio and the map. */
function keepPalette(href: string, params: URLSearchParams): string {
  return keep(href, params, "palette", "harbor");
}

function keep(href: string, params: URLSearchParams, key: string, value: string): string {
  if (params.get(key) !== value) return href;
  const [path, query] = href.split("?");
  const next = new URLSearchParams(query ?? "");
  next.set(key, value);
  return `${path}?${next.toString()}`;
}
