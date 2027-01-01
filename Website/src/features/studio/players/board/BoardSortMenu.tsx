"use client";

import { SortIcon } from "@/components/shell/icons";
import { boardSortChoices, DEFAULT_BOARD_SORT, writeBoardSort } from "@/lib/research/broadcast/boardFilters";
import { PLAYERS_BOARD_DEFAULTS } from "@/lib/routes";
import { BoardMenu } from "./BoardMenu";
import type { BoardModel } from "./useBoard";

/** The order where the headings are hidden, and wherever grades can be sorted by. */
export function BoardSortMenu({ board }: { board: BoardModel }) {
  const { offer, filters } = board;
  const choices = boardSortChoices(offer.graded);
  const value = writeBoardSort(filters.sort) ?? PLAYERS_BOARD_DEFAULTS.sort;
  return (
    <BoardMenu
      name="sort"
      label="Sort by"
      prefix="Sort"
      current={choices.find((choice) => choice.value === value)?.label ?? ""}
      on={filters.sort?.key !== DEFAULT_BOARD_SORT.key || filters.sort.direction !== DEFAULT_BOARD_SORT.direction}
      options={choices}
      value={value}
      align="end"
      caret={false}
      menuClassName="max-h-[26rem]"
      wrapper={offer.graded ? undefined : "@xl:hidden"}
      className="w-9 justify-center! px-0! max-sm:w-11"
      onSelect={(next) => board.setSort(choices.find((choice) => choice.value === next)?.sort ?? null)}
    >
      <SortIcon className="size-4 shrink-0" />
    </BoardMenu>
  );
}
