"use client";

import { useRef } from "react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useClassicPalette, withClassicPalette } from "@/components/shell/classicPalette";
import { LinkTabs } from "@/components/ui/Tabs";
import { useKeepInRow, useScrollFades } from "@/components/ui/useScrollFades";
import { useRememberGameTab } from "@/hooks/useGameTabMemory";
import { cn } from "@/lib/cn";
import { GAME_SECTIONS, GAME_SECTION_LABELS, routes, type GameSection } from "@/lib/routes";

/** The tab the user is on, read from the URL segment below the game layout. */
function useGameSection(): GameSection {
  const segment = useSelectedLayoutSegment();
  return GAME_SECTIONS.includes(segment as GameSection) ? (segment as GameSection) : GAME_SECTIONS[0];
}

interface GameSwitcherProps {
  league: string;
  activeGameId: string;
  games: readonly { id: string; label: string }[];
}

/**
 * Links for jumping to another game on the slate, staying on the same tab. Only the current game is a pill.
 * Where the row is too narrow it scrolls sideways, fades on the side with more games, and keeps the current one in view.
 */
export function GameSwitcher({ league, activeGameId, games }: GameSwitcherProps) {
  const section = useGameSection();
  const { palette } = useClassicPalette();
  const list = useRef<HTMLElement>(null);
  const { update, fades } = useScrollFades(list);
  useKeepInRow(list, '[aria-current="page"]', activeGameId, update);
  return (
    <nav
      ref={list}
      onScroll={update}
      aria-label="Games on this slate"
      className={cn("no-scrollbar flex select-none items-center gap-0.5 overflow-x-auto", fades)}
    >
      {games.map((game) => {
        const active = game.id === activeGameId;
        return (
          <Link
            key={game.id}
            href={withClassicPalette(routes.game(league, game.id, section), palette)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-lg px-3 py-1.5 font-mono text-label transition",
              active ? "bg-highlight font-bold text-highlight-fg" : "text-fg-muted hover:bg-control hover:text-fg",
            )}
          >
            {game.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Remembers the tab the reader is on, for "Research matchup" links back to this game. Draws nothing. */
export function RememberGameTab({ gameId }: { gameId: string }) {
  useRememberGameTab(gameId);
  return null;
}

/** Odds / Lineups / Injuries / Team comparison. Each tab is its own page. */
export function SectionTabs({ league, gameId }: { league: string; gameId: string }) {
  const section = useGameSection();
  const { palette } = useClassicPalette();
  return (
    <LinkTabs
      label="Game sections"
      tabs={GAME_SECTIONS.map((id) => ({
        href: withClassicPalette(routes.game(league, gameId, id), palette),
        label: GAME_SECTION_LABELS[id],
        active: id === section,
      }))}
    />
  );
}