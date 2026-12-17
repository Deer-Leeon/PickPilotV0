"use client";

import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { Game, GameStatus } from "@/data/types";
import { formatMatchup, formatTipTime } from "@/lib/format";
import { tipWindow } from "@/lib/research/studio/tipWindow";
import { StudioMatchupPair } from "../shared/StudioMatchupPair";

/** The player's game, drawn the same way as the Matchup header. On a phone the label sits above the matchup; from 640px it sits on the left. */
export function PlayerGameBar({
  game,
  night,
  onSelect,
  hrefFor,
  lead,
}: {
  game: Game;
  night: readonly Game[];
  onSelect: (gameId: string) => void;
  /** The address `onSelect` writes, so the game still opens when the handler is not attached. */
  hrefFor?: (gameId: string) => string;
  lead?: { label: string; href: string };
}) {
  const window = game.status === "scheduled" ? tipWindow(game.startsAt) : null;
  return (
    <div className="flex max-w-full flex-col items-center gap-1 sm:flex-row sm:items-center sm:gap-x-4">
      <p className="flex shrink-0 flex-col items-center gap-0.5 text-center whitespace-nowrap sm:items-end sm:text-right">
        <span className="text-body font-semibold text-fg">{heading(game.status)}</span>
        <span className="text-label font-medium text-fg-muted tabular-nums">
          {formatTipTime(game.startsAt)}
          {window ? <span className="text-fg-subtle"> · {window}</span> : null}
        </span>
      </p>
      <ChoiceMenu
        label="Choose a game"
        value={game.id}
        onSelect={onSelect}
        lead={lead}
        align="center"
        menuClassName="w-72"
        className="px-2 py-1.5 max-sm:px-1"
        options={night.map((entry) => ({ value: entry.id, label: formatMatchup(entry), detail: formatTipTime(entry.startsAt), href: hrefFor?.(entry.id) }))}
      >
        <span className="sr-only">
          {game.away.team.fullName} at {game.home.team.fullName}
          {game.status === "final" ? " Final" : ""}
        </span>
        <StudioMatchupPair game={game} open />
      </ChoiceMenu>
    </div>
  );
}

/** A game still to be played is his next one. A started or finished game is named for what it is. */
function heading(status: GameStatus): string {
  if (status === "final") return "Final:";
  if (status === "live") return "Live:";
  if (status === "postponed") return "Postponed:";
  return "Next Game:";
}
