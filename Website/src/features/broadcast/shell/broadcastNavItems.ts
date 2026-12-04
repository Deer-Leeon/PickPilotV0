"use client";

import { usePathname } from "next/navigation";
import { parseAsString, useQueryStates } from "nuqs";
import { GamesIcon, LeadersIcon, PropsIcon } from "@/components/shell/icons";
import { recentPlayerFor } from "@/components/shell/recentPlayer";
import { useRecentStore } from "@/components/shell/recentStore";
import type { Game, SlateDate } from "@/data/types";
import { useHydrated } from "@/hooks/useHydrated";
import { locateBroadcastGame } from "@/lib/research/broadcast/broadcast";
import { routes } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";
import { useBroadcastPalette, withBroadcastPalette } from "./broadcastPalette";

export type BroadcastNavId = "games" | "players" | "leaders";

export interface BroadcastNavItem {
  id: BroadcastNavId;
  label: string;
  href: string;
  Icon: typeof GamesIcon;
  /** Leaders sits after the main items, smaller and quieter. */
  secondary: boolean;
}

interface NavContext {
  date?: string;
  gameId?: string;
  playerId?: string;
}

/** A matchup belongs to a game, so Games stays lit there. */
export function activeBroadcastNav(pathname: string): BroadcastNavId {
  if (pathname.includes("/broadcast/leaders")) return "leaders";
  if (pathname.includes("/broadcast/players")) return "players";
  return "games";
}

/** The links for one context. With no context they open tonight's pages. */
export function broadcastNavItems(league: string, context: NavContext = {}): BroadcastNavItem[] {
  return [
    { id: "games", label: "Games", href: routes.broadcast(league, context.gameId, context.date), Icon: GamesIcon, secondary: false },
    {
      id: "players",
      label: "Players",
      href: routes.broadcastPlayers(league, { playerId: context.playerId, date: context.date, gameId: context.playerId ? undefined : context.gameId }),
      Icon: PropsIcon,
      secondary: false,
    },
    { id: "leaders", label: "Leaders", href: routes.broadcastLeaders(league, context.date), Icon: LeadersIcon, secondary: true },
  ];
}

/**
 * The date and game in view. On a matchup they are the game's own, which the
 * URL names by `?game` alone; elsewhere they are `?date` and `?game`.
 */
export function broadcastPlace(
  pathname: string,
  query: { date: string | null; game: string | null },
  dates: readonly SlateDate[],
  games: readonly Game[],
): { date: string; today: string; gameId?: string } {
  const today = defaultSlateDate(dates);
  if (pathname.includes("/broadcast/matchup")) {
    const slates = Object.fromEntries(dates.map(({ date }) => [date, games.filter((game) => game.date === date)]));
    const located = locateBroadcastGame(slates, query.game, today);
    return { date: located?.date ?? today, today, gameId: located?.game.id };
  }
  const date = query.date && dates.some((entry) => entry.date === query.date) ? query.date : today;
  const gameId = query.game && games.some((game) => game.id === query.game && game.date === date) ? query.game : undefined;
  return { date, today, gameId };
}

/**
 * The rail and tab bar links for the page in view. Every link keeps the date;
 * Games keeps the game; Players returns to the player last researched when he
 * plays on that date (and, on a matchup, in that game), or opens that game.
 */
export function useBroadcastNavItems(league: string, dates: readonly SlateDate[], games: readonly Game[]): BroadcastNavItem[] {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const [query] = useQueryStates({ date: parseAsString, game: parseAsString });
  const lastPlayer = useRecentStore((state) => state.lastPlayer);
  const { date, today, gameId } = broadcastPlace(pathname, query, dates, games);
  const onMatchup = pathname.includes("/broadcast/matchup");
  const player = hydrated ? recentPlayerFor(lastPlayer, { date, gameId: onMatchup ? gameId : undefined }) : undefined;
  const { palette } = useBroadcastPalette();
  return broadcastNavItems(league, {
    date: date !== today ? date : undefined,
    gameId,
    playerId: player,
  }).map((item) => ({ ...item, href: withBroadcastPalette(item.href, palette) }));
}
