"use client";

import { GamesIcon, LeadersIcon, PropsIcon } from "@/components/shell/icons";
import type { SlateDate } from "@/data/types";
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
}

/** Matchup and a team belong to a game, so Games stays lit there. */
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
      href: routes.studioPlayers(league, undefined, context.date),
      Icon: PropsIcon,
      secondary: false,
    },
    { id: "leaders", label: "Leaders", href: routes.studioLeaders(league, context.date), Icon: LeadersIcon, secondary: true },
  ];
}

/**
 * The rail and tab bar links for the page in view. Every link keeps the saved
 * date, and tonight is left out of the URL. Players opens the board.
 */
export function useStudioNavItems(league: string, dates: readonly SlateDate[]): StudioNavItem[] {
  const { selectedDate, today } = useStudioDate(dates);
  const date = selectedDate !== today ? selectedDate : undefined;
  const stamp = useStampStudio();
  return studioNavItems(league, { date }).map((item) => ({
    ...item,
    href: stamp(item.href),
  }));
}
