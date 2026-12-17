"use client";

import type { ReactNode } from "react";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import { SideScroller } from "@/components/ui/SideScroller";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatMatchup, formatTipTime } from "@/lib/format";

const ALL_GAMES = "";

export interface GameCrumb {
  /** The date's games in tip order. */
  night: readonly Game[];
  /** The game in use, or null for "All games". */
  selectedId: string | null;
  /** The game the crumb names when none is selected, e.g. the player's own game. */
  shownId?: string | null;
  /** Offer "All games" as the first choice. */
  allGames?: boolean;
  onSelect: (gameId: string) => void;
  /** The address `onSelect` writes for this game. */
  hrefFor?: (gameId: string) => string;
  /** A link above the games, e.g. to the matchup of the game in the crumb. */
  lead?: { label: string; href: string };
  /** What the trigger shows instead of the matchup and tip, e.g. a two-line version on a phone. */
  label?: ReactNode;
  /** Hide this crumb below 640px, when the page names the game in its own row. */
  wideOnly?: boolean;
}

export interface ContextBarProps {
  /** The first crumb: the page's date choice. */
  date: ReactNode;
  /** Brings the row back to its last crumb when it changes. */
  resetKey: string;
  game?: GameCrumb;
  /** The player in front, as the last crumb. */
  player?: string | null;
  /** Show the player crumb only from this width up, where the page does not name the player itself. */
  playerFrom?: "lg";
  /** Beside the crumbs, outside the scrolling row, e.g. the phone's Stand Outs button. */
  trailing?: ReactNode;
  /** Which end the crumbs open on. The date stays in view when the row opens at the start. */
  start?: "start" | "end";
  /** Replaces the row's spacing. */
  className?: string;
}

/**
 * Where the page is: date › game › player. The game is a menu that switches
 * the page through its own URL rules. On phones the crumbs scroll sideways,
 * ending on the last one, and `trailing` stays beside them.
 */
export function ContextBar({ date, resetKey, game, player, playerFrom, trailing, start = "end", className }: ContextBarProps) {
  const playerClass = playerFrom === "lg" ? "hidden lg:inline" : undefined;
  return (
    <nav aria-label="Context" className={cn("flex shrink-0 items-center gap-1", className ?? "px-1.5 pt-3 sm:px-3.5")}>
      {/* 44px tall where the row draws 32px, so each crumb's tap area fits without scrolling the row up and down. */}
      <SideScroller start={start} resetKey={resetKey} className="-my-1.5 flex min-w-0 flex-1 items-center gap-1 py-1.5">
        {date}
        {game ? (
          <span className={game.wideOnly ? "hidden sm:contents" : "contents"}>
            <Separator />
            <GameMenu crumb={game} />
          </span>
        ) : null}
        {player ? (
          <>
            <Separator className={playerClass} />
            <span aria-current="page" className={cn("shrink-0 px-2.5 py-1.5 text-body font-semibold whitespace-nowrap text-fg", playerClass)}>
              {player}
            </span>
          </>
        ) : null}
      </SideScroller>
      {trailing}
    </nav>
  );
}

function GameMenu({ crumb }: { crumb: GameCrumb }) {
  const shown = crumb.night.find((entry) => entry.id === (crumb.selectedId ?? crumb.shownId));
  const options = crumb.night.map((entry) => ({ value: entry.id, label: formatMatchup(entry), detail: formatTipTime(entry.startsAt), href: crumb.hrefFor?.(entry.id) }));
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <ChoiceMenu
      label="Choose a game"
      value={crumb.selectedId ?? ALL_GAMES}
      onSelect={crumb.onSelect}
      lead={crumb.lead}
      options={crumb.allGames ? [{ value: ALL_GAMES, label: "All games", detail: `${crumb.night.length} on the slate`, href: crumb.hrefFor?.("") }, ...options] : options}
      className="tap-target text-body font-medium text-fg-soft"
    >
      {crumb.label ? (
        crumb.label
      ) : shown ? (
        <>
          {formatMatchup(shown)} <span className="hidden text-fg-muted sm:inline">· {formatTipTime(shown.startsAt)}</span>
        </>
      ) : (
        "All games"
      )}
    </ChoiceMenu>
    </span>
  );
}

function Separator({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("shrink-0 text-body text-fg-faint", className)}>
      ›
    </span>
  );
}
