"use client";

import { ButtonTabs } from "@/components/ui/Tabs";
import type { Game } from "@/data/types";
import { formatRecord } from "@/lib/format";
import { MATCHUP_PARENT_LABELS, type MatchupParent } from "@/lib/routes";

/**
 * The parent tabs in the Matchup header, above the scroll area. One tab fills
 * the row. Two share it equally, and the underline marks the open parent.
 */
export function StudioMatchupBar({
  game,
  parents,
  parent,
  onParent,
}: {
  game: Game;
  parents: readonly MatchupParent[];
  parent: MatchupParent;
  onParent: (parent: MatchupParent) => void;
}) {
  return (
    <div className="px-5 sm:px-8 sm:pt-1">
      <h1 className="sr-only">
        {game.away.rank != null ? `${game.away.rank} ` : ""}
        {game.away.team.fullName} ({formatRecord(game.away.record)}) {game.neutral === true ? "vs" : "at"}{" "}
        {game.home.rank != null ? `${game.home.rank} ` : ""}
        {game.home.team.fullName} ({formatRecord(game.home.record)})
        {game.neutral === true ? ", Neutral" : ""}
      </h1>
      <ButtonTabs
        label="Matchup phases"
        tabs={parents.map((value) => ({ value, label: MATCHUP_PARENT_LABELS[value] }))}
        value={parent}
        onChange={onParent}
        stretch
        size="md"
        className="w-full [&_[role=tab]]:inline-flex [&_[role=tab]]:h-11 [&_[role=tab]]:items-center [&_[role=tab]]:justify-center"
      />
    </div>
  );
}
