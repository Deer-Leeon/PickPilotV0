"use client";

import { useRef } from "react";
import { ChoiceList } from "@/components/ui/ChoiceList";
import { cn } from "@/lib/cn";
import { COLUMN_LIST } from "../ColumnOdds";
import { SearchHitList } from "../search/SearchHitList";
import { ColumnGameList } from "./ColumnGameList";
import { gamesMenu } from "./ColumnGamesMenu";
import { ColumnSearchResults } from "./ColumnSearchResults";
import { statMenu } from "./ColumnStatMenu";
import type { ColumnBodyModel } from "./useColumnBody";
import { useResultsScroll } from "./useResultsScroll";
import { useRevealInColumn } from "./useRevealInColumn";

/** What fills the column under its header: the games, the search results, or a menu opened in place. */
export function ColumnList({ body, className }: { body: ColumnBodyModel; className?: string }) {
  const { column, menu, listId } = body;
  const { search } = column;
  const list = useRef<HTMLDivElement>(null);
  useRevealInColumn(list, { gameId: column.shown?.game.id ?? null, playerId: column.selectedId, covered: Boolean(menu || search.results || body.showRecent), keep: !menu && Boolean(search.results) });
  useResultsScroll(list, { query: search.query, playerId: column.selectedId, shown: !menu && Boolean(search.results) });
  const hits = { listId, search, active: body.active, setActive: body.setActive, hint: body.hint, dropHint: body.dropHint, onPick: body.pick, odds: true };
  const spec = menu === "stat" ? statMenu(column) : menu === "games" ? gamesMenu(column) : null;
  const closeMenu = () => {
    document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(`${listId}-list`)}"][aria-expanded="true"]`)?.focus({ preventScroll: true });
    body.setMenu(null);
  };
  return (
    <div ref={list} id={`${listId}-list`} data-column-list="" className={cn(COLUMN_LIST, "px-3 pb-3", className)}>
      {spec ? (
        <div role="group" aria-label={spec.label}>
          <ChoiceList
            options={spec.options}
            groups={spec.groups}
            value={spec.value}
            lead={spec.lead}
            roomy
            onLead={closeMenu}
            onChoose={(value) => {
              closeMenu();
              if (value !== spec.value || spec.again) spec.onSelect(value);
            }}
          />
        </div>
      ) : (
        // Pressing a result must not take focus from the field first, or the recent picks would vanish under the pointer.
        <div onMouseDown={body.focused ? (event) => event.preventDefault() : undefined}>
          {search.results ? (
            <ColumnSearchResults
              {...hits}
              selectedId={column.selectedId}
              onQuery={(query) => {
                body.setQuery(query);
                body.field.current?.focus({ preventScroll: true });
              }}
            />
          ) : (
            <>
              {body.showRecent ? (
                <div className="pb-3">
                  <SearchHitList {...hits} label="Recent searches" sections={[{ heading: "Recent", hits: search.recent }]} />
                </div>
              ) : null}
              <ColumnGameList column={column} surface={body.sheet ? "bg-panel" : "bg-card"} onSelect={body.select} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
