"use client";

import { boardStatGroups, DEFAULT_BOARD_FILTERS } from "@/lib/research/broadcast/boardFilters";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { BoardMenu } from "./BoardMenu";
import type { BoardModel } from "./useBoard";

/** One or more stats, each listed as its own row per player. */
export function BoardStatsMenu({ board }: { board: BoardModel }) {
  const { offer, stats, statsLabel } = board;
  const plain = stats.join() === DEFAULT_BOARD_FILTERS.stats.join();
  const groups = boardStatGroups(offer.stats).map((group) => ({ label: group.label, options: group.stats.map((stat) => ({ value: stat, label: STAT_FAMILIES[stat].label })) }));
  const find = (value: string) => offer.stats.find((stat) => stat === value)!;
  const first = STAT_FAMILIES[stats[0]!];
  const rest = stats.length > 1 ? ` +${stats.length - 1}` : "";
  return (
    <BoardMenu
      name="stats"
      label="Choose stats"
      prefix="Stats"
      current={statsLabel}
      on={!plain}
      menuClassName={offer.stats.length > 8 ? "w-72 max-h-[32rem]" : "w-72 max-h-none"}
      multi={{
        label: "Stats",
        groups,
        checked: stats,
        onToggle: (value) => board.toggleStat(find(value)),
        onOnly: (value) => board.onlyStat(find(value)),
        actions: [
          { label: "Select all", onPress: board.allStats, disabled: stats.length === offer.stats.length },
          { label: "Reset", onPress: board.resetStats, disabled: plain },
        ],
      }}
    >
      <span className="sm:hidden">
        {first.shortLabel}
        {rest}
      </span>
      <span className="max-sm:hidden">{statsLabel}</span>
    </BoardMenu>
  );
}
