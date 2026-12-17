"use client";

import { cn } from "@/lib/cn";
import { SheetPicker } from "@/components/ui/SheetPicker";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { PropRosterBody, PropRosterControls, PropRosterList, type PropRosterBodyProps } from "./PropRosterBody";

type RosterProps = Omit<PropRosterBodyProps, "listClassName">;

/**
 * The game's players and their featured props: a narrow column beside the
 * chart from a 48rem page. Below that width the column is hidden, and
 * `PlayerChange` opens this same list as a sheet.
 */
export function PropRoster({ onSelect, brief, ...body }: RosterProps) {
  return (
    <aside className={cn("hidden shrink-0 flex-col bg-card @3xl:flex", brief ? "@3xl:w-72" : "@3xl:w-64")}>
      <PropRosterBody {...body} brief={brief} onSelect={onSelect} listClassName="min-h-0 flex-1 overflow-y-auto" />
    </aside>
  );
}

/** Opens the roster as a sheet. Hidden once the page is wide enough for the column. */
export function PlayerChange({ current, onSelect, brief, touch, ...body }: RosterProps & { current: BroadcastPropPlayer | null }) {
  // The sheet rises from the bottom only on a phone; the side sheet from 640px keeps the column's sizes.
  const phone = !useMediaQuery(MEDIA.sm);
  const choose = (close: () => void) => (id: string) => {
    close();
    onSelect(id);
  };
  return (
    <SheetPicker
      className="shrink-0 @3xl/page:hidden"
      sheetClassName="roster-board"
      title="Players"
      size="full"
      actionLabel={current ? "Change player" : "Choose a player"}
      disabled={!body.game}
      banner={
        phone ? (
          <PropRosterControls
            game={body.game}
            side={body.side}
            query={body.query}
            category={body.category}
            sort={body.sort}
            onQuery={body.onQuery}
            onCategory={body.onCategory}
            onSort={body.onSort}
            onSide={body.onSide}
            brief={brief}
            touch={touch}
          />
        ) : undefined
      }
    >
      {(close) =>
        phone ? (
          <PropRosterList
            league={body.league}
            game={body.game}
            selectedId={body.selectedId}
            query={body.query}
            brief={brief}
            onSelect={choose(close)}
            hrefFor={body.hrefFor}
          />
        ) : (
          <PropRosterBody {...body} brief={brief} onSelect={choose(close)} />
        )
      }
    </SheetPicker>
  );
}
