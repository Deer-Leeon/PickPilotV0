"use client";

import { ChevronDownIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";
import { BOARD_SORT_LABELS, type BoardSortKey } from "@/lib/research/broadcast/boardFilters";
import { BOARD_SAMPLE_LABELS } from "@/lib/research/broadcast/boardSample";
import { BOARD_COLUMNS } from "./PlayerBoardRow";
import type { BoardModel } from "./useBoard";

/** The column headings. Pressing one sorts, reverses and then returns to the biggest line first. */
export function BoardHeadings({ board }: { board: BoardModel }) {
  return (
    <div role="group" aria-label="Sort columns" className={cn("hidden items-center px-3 pb-1.5 text-caption font-medium whitespace-nowrap text-fg-subtle @xl:grid", BOARD_COLUMNS)}>
      <Heading board={board} by="player" className="col-span-2 -ml-1.5 justify-self-start" />
      <span className="text-center">{BOARD_SAMPLE_LABELS[board.sample]}</span>
      <Heading board={board} by="line" />
      <Heading board={board} by="hitRate" />
      <Heading board={board} by="def" />
    </div>
  );
}

function Heading({ board, by, className = "justify-self-center" }: { board: BoardModel; by: BoardSortKey; className?: string }) {
  const sort = board.filters.sort?.key === by ? board.filters.sort.direction : null;
  const label = BOARD_SORT_LABELS[by];
  return (
    <button
      type="button"
      data-board-sort={by}
      data-direction={sort ?? undefined}
      aria-label={sort ? `${label}, sorted ${sort === "asc" ? "ascending" : "descending"}` : `Sort by ${label}`}
      onClick={() => board.cycleSort(by)}
      className={cn("relative flex h-7 items-center rounded-md px-1.5 transition-colors", sort ? "bg-tint font-semibold text-fg" : "hover:bg-tint hover:text-fg active:bg-tint", className)}
    >
      {label}
      {sort ? <ChevronDownIcon aria-hidden="true" className={cn("absolute top-1/2 left-full size-3 -translate-y-1/2", sort === "asc" && "rotate-180")} /> : null}
    </button>
  );
}
