"use client";

import { usePathname } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import { GamesIcon, LeadersIcon, PropsIcon } from "@/components/shell/icons";
import { recentPlayerFor } from "@/components/shell/recentPlayer";
import { useRecentStore } from "@/components/shell/recentStore";
import type { ShellGame, SlateDate } from "@/data/types";
import { useHydrated } from "@/hooks/useHydrated";
import { routes } from "@/lib/routes";
import { useStampStudio, useStudioDate } from "../studioParams";

export type StudioNavId = "games" | "players" | "leaders";

export interface StudioNavItem {
  id: StudioNavId;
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

/** Matchup belongs to a game, so Games stays lit there. */
export function activeStudioNav(pathname: string): StudioNavId {
  if (pathname.includes("/studio/leaders")) return "leaders";
  if (pathname.includes("/studio/players")) return "players";
  return "games";
}

/** The links for one context. With no context they open tonight's pages. */
export function studioNavItems(league: string, context: NavContext = {}): StudioNavItem[] {
  return [
    { id: "games", label: "Games", href: routes.studioGames(league, context.date), Icon: GamesIcon, secondary: false },
    {
      id: "players",
      label: "Players",
      href: routes.studioPlayers(league, context.playerId, context.date, context.gameId),
      Icon: PropsIcon,
      secondary: false,
    },
    { id: "leaders", label: "Leaders", href: routes.studioLeaders(league, context.date), Icon: LeadersIcon, secondary: true },
  ];
}

/**
 * The rail and tab bar links for the page in view. Every link keeps the saved
 * date, and tonight is left out of the URL. Players keeps the game (on
 * Matchup, the game in front) and returns to the player last opened when they
 * play on that date and in that game.
 */
export function useStudioNavItems(league: string, dates: readonly SlateDate[], games: readonly ShellGame[]): StudioNavItem[] {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { selectedDate, today } = useStudioDate(dates);
  const [game] = useQueryState("game", parseAsString);
  const lastPlayer = useRecentStore((state) => state.lastPlayer);
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const requested = game && night.some((entry) => entry.id === game) ? game : undefined;
  const gameId = pathname.includes("/studio/matchup") ? (requested ?? night[0]?.id) : requested;
  const player = hydrated ? recentPlayerFor(lastPlayer, { date: selectedDate, gameId }) : undefined;
  const date = selectedDate !== today ? selectedDate : undefined;
  const stamp = useStampStudio();
  return studioNavItems(league, { date, gameId, playerId: player }).map((item) => ({
    ...item,
    href: stamp(item.href),
  }));
}
