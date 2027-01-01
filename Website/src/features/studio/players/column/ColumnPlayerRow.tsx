"use client";

import { useId } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { Badge, GradeBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { unlinedForm } from "@/lib/research/broadcast/unlinedForm";
import { ColumnForm, ColumnOdds, MARKED_LINK, MARKED_ROW, ODDS_ROW, RowMark, RowMarkSlot, ODDS_ROW_AVATAR, ODDS_ROW_ODDS, useColumnOdds } from "../ColumnOdds";

/** Beside the middle of the headshot in a narrow list, and on the name's first line in a wide one. */
const SLOT_OFFSET = "self-start @max-[18.5rem]/column:mt-1 @min-[18.5rem]/column:-my-0.5";

/** One player under his club, with his book, line, prices and grade on the chosen stat. */
export function ColumnPlayerRow({ row, selected, href, onSelect, onWarm }: { row: BoardRow; selected: boolean; href: string; onSelect: () => void; onWarm: () => void }) {
  const id = useId();
  const prices = useColumnOdds(row);
  const form = prices ? null : unlinedForm(row);
  const below = Boolean(prices || form);
  const mark = row.injury;
  const markId = `${id}-injury`;
  const pinned = Boolean(mark) && below;
  const inset = "px-1.5 py-2 @min-[17rem]/column:px-2";
  return (
    <li data-column-player={row.id} className={mark ? MARKED_ROW : undefined}>
      <a
        href={href}
        onClick={(event) => openPlayerClick(event, onSelect)}
        onPointerEnter={onWarm}
        onFocus={onWarm}
        aria-current={selected ? "true" : undefined}
        aria-label={`Show ${row.name}`}
        aria-describedby={cn(mark && markId, below && id) || undefined}
        className={cn(ODDS_ROW, inset, "min-h-11 gap-x-2 rounded-lg text-left transition-colors @min-[17rem]/column:gap-x-2.5", pinned && MARKED_LINK, selected ? "bg-accent/15" : "hover:bg-tint active:bg-tint")}
      >
        <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className={cn("@min-[18.5rem]/column:size-10", below && ODDS_ROW_AVATAR)} />
        <span className={cn("flex min-w-0 items-center gap-2", pinned && "self-start @max-[18.5rem]/column:min-h-8")}>
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className={cn("min-w-0 text-body break-words text-fg", selected ? "font-semibold" : "font-medium")}>{row.name}</span>
            {row.position ? <Badge>{row.position}</Badge> : null}
          </span>
          {row.grade ? <GradeBadge grade={row.grade} /> : null}
          {mark ? <RowMarkSlot className={pinned ? SLOT_OFFSET : undefined} /> : null}
        </span>
        {prices ? <ColumnOdds prices={prices} id={id} className={ODDS_ROW_ODDS} /> : form ? <ColumnForm form={form} id={id} className={ODDS_ROW_ODDS} /> : null}
      </a>
      {mark ? <RowMark mark={mark} id={markId} below={below} inset={inset} className={pinned ? SLOT_OFFSET : undefined} /> : null}
    </li>
  );
}
