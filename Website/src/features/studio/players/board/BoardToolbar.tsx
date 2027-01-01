"use client";

import { Button } from "@/components/ui/Button";
import { ColumnSheet } from "../column/ColumnSheet";
import { SearchChips } from "../search/SearchChips";
import type { PlayersColumnModel } from "../usePlayersColumn";
import { BoardGamesMenu } from "./BoardGamesMenu";
import { BoardSampleMenu } from "./BoardSampleMenu";
import { BoardSearch, type BoardSearchKeys } from "./BoardSearch";
import { BoardSortMenu } from "./BoardSortMenu";
import { BoardStatsMenu } from "./BoardStatsMenu";
import type { BoardModel } from "./useBoard";

/** Search, filters, the count and Reset, with what the search understood underneath. */
export function BoardToolbar({ board, keys, column }: { board: BoardModel; keys: BoardSearchKeys; column: PlayersColumnModel }) {
  return (
    <div role="search" aria-label="Players" className="flex flex-col gap-2 px-3 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <ColumnSheet column={column} />
        <BoardSearch keys={keys} />
        <BoardGamesMenu board={board} />
        <BoardStatsMenu board={board} />
        <BoardSampleMenu board={board} />
        <BoardSortMenu board={board} />
        <div className="ml-auto flex min-h-9 items-center gap-1">
          <p role="status" data-board-count="" className="px-1 text-label whitespace-nowrap text-fg-muted tabular-nums">
            {board.count}
          </p>
          {board.changed ? (
            <Button variant="ghost" onClick={board.reset} className="max-sm:h-11">
              Reset
            </Button>
          ) : null}
        </div>
      </div>
      {board.results ? <SearchChips chips={board.results.chips} onRemove={keys.setQuery} className="" /> : null}
    </div>
  );
}
