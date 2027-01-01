"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { rateToneClass } from "@/components/research/rateTone";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { unlinedForm } from "@/lib/research/broadcast/unlinedForm";
import { rowLineLabel } from "@/lib/research/propWording";
import type { SlateHit } from "@/lib/search/slateSearch";
import { ColumnForm, ColumnOdds, MARKED_LINK, MARKED_ROW, ODDS_ROW, RowMark, RowMarkSlot, ODDS_ROW_AVATAR, ODDS_ROW_ODDS, useColumnOdds } from "../ColumnOdds";
import { ClubPair } from "./ClubPair";
import { Emphasized } from "./Emphasized";

/** Beside the middle of the name and the line under it. */
const SLOT_OFFSET = "mt-1.5 self-start";

/** One player or game the search found. */
export function SearchHit({
  hit,
  id,
  active,
  held = false,
  onRelease,
  href,
  onPick,
  onHover,
  strip = false,
  odds = false,
  current = false,
}: {
  hit: SlateHit;
  id: string;
  active: boolean;
  /** The arrow keys reached it, so an injury mark shows its hint. */
  held?: boolean;
  onRelease?: () => void;
  href: string;
  onPick: () => void;
  onHover: () => void;
  /** A filled tile in a row of them. */
  strip?: boolean;
  /** The line and its prices under the name, with the hit rate beside it. */
  odds?: boolean;
  /** The player whose chart is open. */
  current?: boolean;
}) {
  const row = hit.kind === "player" ? hit.row : null;
  const prices = useColumnOdds(odds ? row : null);
  const form = odds && row && !prices ? unlinedForm(row) : null;
  const below = Boolean(prices || form);
  const rate = row && row.rate !== null ? <span className={cn("text-caption font-semibold tabular-nums", rateToneClass(row.rate))}>{formatPercent(row.rate)}</span> : null;
  const name = (
    <span className={cn("block text-body break-words", hit.spans.length > 0 ? "text-fg-soft" : "font-medium text-fg", current && "font-semibold text-fg")}>
      <Emphasized text={hit.title} spans={hit.spans} />
    </span>
  );
  const mark = row?.injury;
  const markId = `${id}-injury`;
  const text = (
    <>
      {prices ? (
        <span className="flex items-baseline justify-between gap-2">
          <span className="min-w-0">{name}</span>
          {rate}
        </span>
      ) : (
        name
      )}
      <span className="block text-caption text-fg-muted">{hit.detail}</span>
    </>
  );
  const side =
    !prices && row && row.line !== null && row.stat ? (
      <span className="flex shrink-0 flex-col items-end whitespace-nowrap tabular-nums">
        <span className="text-label font-semibold text-fg">{rowLineLabel(row)}</span>
        {rate}
      </span>
    ) : null;
  return (
    <li role="presentation" onPointerMove={mark && !active ? onHover : undefined} className={cn(mark && MARKED_ROW, strip && "flex") || undefined}>
      <a
        id={id}
        href={href}
        role="option"
        aria-selected={active}
        aria-current={current ? "true" : undefined}
        aria-describedby={mark ? markId : undefined}
        tabIndex={-1}
        data-search-hit={hit.kind}
        onClick={(event) => openPlayerClick(event, onPick)}
        onPointerMove={active || mark ? undefined : onHover}
        className={cn(below ? ODDS_ROW : "flex items-center", "min-h-12 gap-x-2.5 rounded-lg px-2 py-1.5 text-left", mark && below && MARKED_LINK, strip && "w-full", current ? "bg-accent/15" : active ? (strip ? "bg-active" : "bg-raised") : cn("hover:bg-raised active:bg-raised", strip && "bg-card"))}
      >
        {hit.kind === "player" ? <PlayerAvatar name={hit.title} headshotKey={hit.headshotKey} className={cn("size-8", below && ODDS_ROW_AVATAR)} /> : <ClubPair away={hit.away} home={hit.home} />}
        {mark ? (
          <span className={cn("flex min-w-0 flex-1 items-center gap-x-2.5", below && "self-start")}>
            <span className="min-w-0 flex-1">{text}</span>
            {side}
            <RowMarkSlot className={below ? SLOT_OFFSET : undefined} />
          </span>
        ) : (
          <span className={cn("min-w-0 flex-1", strip && "pr-1")}>{text}</span>
        )}
        {prices ? <ColumnOdds prices={prices} className={ODDS_ROW_ODDS} /> : form ? <ColumnForm form={form} className={ODDS_ROW_ODDS} /> : null}
        {mark ? null : side}
      </a>
      {mark ? <RowMark mark={mark} id={markId} below={below} inset="px-2 py-1.5" className={below ? SLOT_OFFSET : undefined} held={held} onRelease={onRelease} inList /> : null}
    </li>
  );
}
