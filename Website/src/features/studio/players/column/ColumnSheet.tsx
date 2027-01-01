"use client";

import { useRef, useState } from "react";
import { CONTROL_FILL } from "@/components/ui/Button";
import { LazySheet } from "@/components/ui/LazySheet";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { useSheetSide } from "@/hooks/useSheetSide";
import { cn } from "@/lib/cn";
import type { PlayersColumnModel } from "../usePlayersColumn";
import { ColumnHeader } from "./ColumnHeader";
import { ColumnList } from "./ColumnList";
import { useColumnBody } from "./useColumnBody";

/**
 * The column as a sheet while the page is too narrow to hold it, on the board
 * and beside an open player's name. Opening a game stays in the sheet;
 * choosing a player closes it.
 */
export function ColumnSheet({ column }: { column: PlayersColumnModel }) {
  const [open, setOpen] = useState(false);
  const from = useRef<HTMLElement | null>(null);
  const side = useSheetSide("left");
  const touch = !useMediaQuery(MEDIA.sm);
  const body = useColumnBody(column, { sheet: true, touch, onDone: () => setOpen(false) });
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          from.current = event.currentTarget;
          body.setMenu(null);
          body.setFocused(false);
          setOpen(true);
        }}
        className={cn("flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-label font-semibold whitespace-nowrap text-fg! transition-colors max-sm:min-h-11 @3xl/page:hidden", CONTROL_FILL)}
      >
        {column.selectedId ? "Change player" : "Choose a player"}
      </button>
      <LazySheet
        open={open}
        onOpenChange={setOpen}
        side={side}
        size="full"
        title="Games and players"
        banner={touch ? <ColumnHeader body={body} /> : undefined}
        initialFocus='[aria-label="Close"]'
        onEscapeKeyDown={(event) => {
          if (body.hint) {
            event.preventDefault();
            body.dropHint();
          } else if (body.menu) {
            event.preventDefault();
            body.setMenu(null);
          } else if (column.search.query && event.target === body.field.current) {
            event.preventDefault();
            body.setQuery("");
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          from.current?.focus({ preventScroll: true });
        }}
      >
        {touch ? (
          <ColumnList body={body} />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <ColumnHeader body={body} />
            <ColumnList body={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" />
          </div>
        )}
      </LazySheet>
    </>
  );
}
