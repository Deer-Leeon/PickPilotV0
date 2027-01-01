"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { LoadMore } from "@/components/ui/LoadMore";
import { SideScroller } from "@/components/ui/SideScroller";
import { useStarted } from "@/hooks/useStarted";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { FoldedPlayersButton } from "../FoldedPlayersButton";
import { DroppedWords, OtherNightsFailed } from "../search/SearchNotes";
import type { PlayersColumnModel } from "../usePlayersColumn";
import { BoardEmpty } from "./BoardEmpty";
import { BoardHeadings } from "./BoardHeadings";
import { BoardSearchIdle, useBoardSearch } from "./BoardSearch";
import { BoardSearchStrip } from "./BoardSearchStrip";
import { BoardToolbar } from "./BoardToolbar";
import { Performer, PlayerBoardRow } from "./PlayerBoardRow";
import type { BoardModel } from "./useBoard";
import { useBoardRows } from "./useBoardRows";

/** Rows in the first HTML, several screens of them. The rest of the batch follows once the page has started. */
const FIRST_ROWS = 40;

/** Publishes the bar's height, so the headings stick right under it. */
function useBarHeight(bar: RefObject<HTMLElement | null>, root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const [from, to] = [bar.current, root.current];
    if (!from || !to) return;
    const watch = new ResizeObserver(() => to.style.setProperty("--board-bar", `${from.offsetHeight}px`));
    watch.observe(from);
    return () => watch.disconnect();
  }, [bar, root]);
}

/** Tonight's board: search and filters, the best hit rates, then one row per prop. */
export function PlayerBoard({ board, column, age }: { board: BoardModel; column: PlayersColumnModel; age: ReactNode }) {
  const { list, performers, results, search } = board;
  const root = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const rows = useBoardRows(board, root);
  const headings = useRef<HTMLDivElement>(null);
  useBarHeight(header, root);
  const keys = useBoardSearch(board, rows.all, header, headings);
  const started = useStarted();
  const { drawn, left } = rows.through(results ? keys.active - keys.offset : -1);
  const empty = list.shown.length === 0;
  return (
    <div ref={root} className="@container flex flex-col pb-4">
      <div ref={header} className="z-20 bg-inset sm:sticky sm:top-0">
        <BoardToolbar board={board} keys={keys} column={column} />
        <BoardSearchIdle board={board} keys={keys} />
      </div>
      {age}
      {performers.length > 0 ? (
        // From 1280px the side card lists the top performers.
        <section aria-label="Top performers" className="xl:hidden @xl:pb-2">
          <h2 className="px-3 text-label font-semibold text-fg-muted">Top performers</h2>
          <SideScroller resetKey={`${board.stats.join()}|${board.sample}`}>
            <ul className="flex w-max items-stretch gap-2 px-3 py-2">
              {performers.map((row) => (
                <li key={row.id} {...flashKey(standOutTargets.player(row.id))}>
                  <Performer row={row} href={board.hrefFor(row)} onSelect={() => board.open(row)} />
                </li>
              ))}
            </ul>
          </SideScroller>
        </section>
      ) : null}
      {results ? <DroppedWords words={results.dropped} className="px-3 pb-2" /> : null}
      {empty ? null : (
        <div ref={headings} className="z-10 bg-inset sm:sticky sm:top-(--board-bar,3.75rem)">
          <BoardHeadings board={board} />
        </div>
      )}
      <div id={results && keys.expanded ? keys.listId : undefined} role={results && keys.expanded ? "listbox" : undefined} aria-label={results && keys.expanded ? "Search results" : undefined}>
        <BoardSearchStrip board={board} keys={keys} />
        {empty ? null : (
          <ul id={`${keys.listId}-rows`} data-board-rows="" role={results ? "group" : undefined} aria-label="Props" className="flex flex-col">
            {(started ? drawn : drawn.slice(0, FIRST_ROWS)).map((row, index) => (
              <PlayerBoardRow
                key={row.key}
                row={row}
                href={board.hrefFor(row)}
                onSelect={() => board.open(row)}
                onWarm={() => board.warm(row.id)}
                spans={results?.spans.get(row.id)}
                id={results ? `${keys.listId}-${keys.offset + index}` : undefined}
                active={Boolean(results) && keys.active === keys.offset + index}
                held={Boolean(results) && keys.hint && keys.active === keys.offset + index}
                onRelease={keys.dropHint}
              />
            ))}
          </ul>
        )}
      </div>
      {empty ? <BoardEmpty board={board} /> : null}
      {left > 0 ? (
        <LoadMore drawn={drawn.length} onMore={rows.more} />
      ) : list.folded.length > 0 ? (
        <FoldedPlayersButton
          open={rows.unfolded}
          folded={list.folded}
          controls={`${keys.listId}-rows`}
          onToggle={rows.fold}
          className="mx-3 mt-2 min-h-9 px-3! text-left hover:bg-tint active:bg-tint max-sm:min-h-11"
        />
      ) : null}
      {results && search.league === "failed" ? <OtherNightsFailed className="px-3 pt-3" /> : null}
    </div>
  );
}
