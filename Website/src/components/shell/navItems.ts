"use client";

import { usePathname } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import type { NavIndex } from "@/data/types";
import { useHydrated } from "@/hooks/useHydrated";
import { routes } from "@/lib/routes";
import { useClassicPalette, withClassicPalette } from "./classicPalette";
import { GamesIcon, LeadersIcon, PropsIcon } from "./icons";
import { recentPlayerFor } from "./recentPlayer";
import { useRecentStore } from "./recentStore";

export type ClassicNavId = "games" | "players" | "leaders";

export interface ClassicNavItem {
  id: ClassicNavId;
  label: string;
  href: string;
  Icon: typeof GamesIcon;
  /** Leaders sits after the main items, smaller and quieter. */
  secondary: boolean;
}

/** A game's pages belong to Games, so Games stays lit there. */
export function activeClassicNav(pathname: string): ClassicNavId {
  const section = pathname.split("/")[2];
  if (section === "players") return "players";
  if (section === "leaders") return "leaders";
  return "games";
}

/** The rail and tab bar links. Players opens the given player, or the players index. */
export function classicNavItems(league: string, { playerId }: { playerId?: string } = {}): ClassicNavItem[] {
  return [
    { id: "games", label: "Games", href: routes.games(league), Icon: GamesIcon, secondary: false },
    {
      id: "players",
      label: "Players",
      href: playerId ? routes.player(league, playerId) : routes.players(league),
      Icon: PropsIcon,
      secondary: false,
    },
    { id: "leaders", label: "Leaders", href: routes.leaders(league), Icon: LeadersIcon, secondary: true },
  ];
}

/**
 * The links for the page in view. Players returns to the player last
 * researched when Classic has a page for them (tonight's slate) and they play
 * on the night in view: the date on Games, or the game's date on a game or
 * player page, where they must also be in that game.
 */
export function useClassicNavItems(league: string, nav: NavIndex): ClassicNavItem[] {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const [date] = useQueryState("date", parseAsString);
  const lastPlayer = useRecentStore((state) => state.lastPlayer);

  const [, , section, detail] = pathname.split("/");
  const gameId =
    section === "games" && detail ? detail : section === "players" && detail ? nav.players.find((player) => player.id === detail)?.gameId : undefined;
  const night = gameId ? nav.games.find((game) => game.id === gameId)?.date : section === "games" && date ? date : nav.slateDate;
  const known = nav.players.some((player) => player.id === lastPlayer?.id && player.gameId === lastPlayer.gameId);
  const playerId = hydrated && known && night ? recentPlayerFor(lastPlayer, { date: night, gameId }) : undefined;
  const { palette } = useClassicPalette();
  return classicNavItems(league, { playerId }).map((item) => ({ ...item, href: withClassicPalette(item.href, palette) }));
}
