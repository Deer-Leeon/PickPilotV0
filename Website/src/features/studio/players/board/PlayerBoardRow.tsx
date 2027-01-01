"use client";

import { useId } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { BoardProp } from "@/lib/research/broadcast/boardProps";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { InjuryMark, InjuryNote } from "@/components/research/InjuryMark";
import { rateToneClass } from "@/components/research/rateTone";
import { formatOdds } from "@/lib/research/odds";
import { defenseTone } from "@/lib/research/standOuts/splits";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { rowLineLabel } from "@/lib/research/propWording";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { Span } from "@/lib/search/normalize";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { Emphasized } from "../search/Emphasized";
import { BoardBars } from "./BoardBars";

/**
 * The photo, the name, then four columns. The headings and the rows share it.
 * The columns are snug from 36rem, roomy from 48rem and spread out from 64rem.
 */
export const BOARD_COLUMNS =
  "@max-xl:gap-x-3 @xl:grid-cols-[2.5rem_minmax(0,1fr)_6.5rem_4.5rem_4rem_3.25rem] @xl:gap-x-2 @3xl:grid-cols-[2.5rem_minmax(0,1fr)_8.5rem_repeat(3,7rem)] @3xl:gap-x-3 @5xl:grid-cols-[2.5rem_minmax(0,2fr)_repeat(4,minmax(8rem,1fr))]";

const ROW_GRID = "grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center px-3 py-2.5";

/** One of the headshots above the list, on the stat that strip belongs to. */
export function Performer({ row, href, onSelect }: { row: BoardRow; href: string; onSelect: () => void }) {
  const noteId = useId();
  const card = (
    <a
      href={href}
      onClick={(event) => openPlayerClick(event, onSelect)}
      aria-label={`Research ${row.name}`}
      aria-describedby={row.injury ? noteId : undefined}
      className="flex h-full w-36 flex-col items-start gap-2 rounded-xl bg-card p-3 text-left hover:bg-raised active:bg-raised"
    >
      <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-14!" />
      <span className="text-body font-semibold text-balance text-fg">{row.name}</span>
      {row.line !== null && row.stat ? <span className="text-label whitespace-nowrap text-fg-muted">{rowLineLabel(row)}</span> : null}
      {row.rate !== null ? <span className={cn("text-name font-semibold tabular-nums", rateToneClass(row.rate))}>{formatPercent(row.rate)}</span> : null}
    </a>
  );
  if (!row.injury) return card;
  return (
    <div className="relative h-full">
      {card}
      {/* In the free corner beside the headshot. */}
      <span className="absolute top-3 right-3 flex">
        <InjuryMark mark={row.injury} />
      </span>
      <InjuryNote mark={row.injury} id={noteId} />
    </div>
  );
}

/**
 * One prop, or a player without one. The parts are written once and
 * placed by the board's width: name and hit rate, then the line, then the
 * bars on a narrow board, and one line of columns from 36rem.
 */
export function PlayerBoardRow({
  row,
  href,
  onSelect,
  onWarm,
  spans,
  id,
  active = false,
  held = false,
  onRelease,
}: {
  row: BoardProp;
  href: string;
  onSelect: () => void;
  onWarm: () => void;
  /** The letters a search matched. */
  spans?: readonly Span[];
  /** Set while a search's arrow keys walk the rows. */
  id?: string;
  active?: boolean;
  /** The arrow keys reached it, so an injury mark shows its hint. */
  held?: boolean;
  onRelease?: () => void;
}) {
  const noteId = useId();
  const mark = row.injury;
  return (
    <li {...flashKey(standOutTargets.boardProp(row.id, row.on))} role={id ? "presentation" : undefined} className={mark ? "relative" : undefined}>
      <a
        id={id}
        role={id ? "option" : undefined}
        aria-selected={id ? active : undefined}
        href={href}
        onClick={(event) => openPlayerClick(event, onSelect)}
        onPointerEnter={onWarm}
        onFocus={onWarm}
        aria-label={row.line === null ? `Research ${row.name}` : `Research ${row.name}, ${STAT_FAMILIES[row.on].label}`}
        aria-describedby={mark ? noteId : undefined}
        className={cn(ROW_GRID, "min-h-11 w-full gap-y-2 text-left hover:bg-tint active:bg-tint", active && "bg-raised", BOARD_COLUMNS)}
      >
        <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-10!" />
        <span className={cn("min-w-0 @max-xl:self-start", mark && "pr-8")}>
          <span className="block text-body font-semibold text-balance text-fg">{spans?.length ? (
            <span className="font-medium text-fg-soft">
              <Emphasized text={row.name} spans={spans} />
            </span>
          ) : (
            row.name
          )}</span>
          <span className="mt-0.5 block text-label text-balance text-fg-muted">
            {row.position} · {row.matchup}
          </span>
        </span>
        <HitRate row={row} />
        {row.line !== null || row.defenseRank !== null ? (
          <span className="col-span-2 col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 @xl:contents">
            <LinePrice row={row} />
            <Defense row={row} />
          </span>
        ) : null}
        <BoardBars bars={row.bars} className="col-span-2 col-start-2 @xl:col-span-1 @xl:col-start-3 @xl:row-start-1 @xl:justify-self-center" />
      </a>
      {mark ? (
        // The row's columns once more, so the mark ends where the name's column does.
        <span className={cn(ROW_GRID, "pointer-events-none absolute inset-0", BOARD_COLUMNS)}>
          <span className="pointer-events-auto col-start-2 row-start-1 flex justify-self-end @max-xl:mt-2 @max-xl:self-start">
            <InjuryMark mark={mark} held={held} onRelease={onRelease} inList={Boolean(id)} />
          </span>
          <RateRoom row={row} />
          <InjuryNote mark={mark} id={noteId} />
        </span>
      ) : null}
    </li>
  );
}

const SIZER = "before:content-[attr(data-size)]";

/** Holds the width of `HitRate` on a narrow board. The figures are drawn by CSS, so the row's text holds them once. */
function RateRoom({ row }: { row: BoardRow }) {
  if (row.rate === null || row.hits === null || row.total === null) return null;
  return (
    <span aria-hidden="true" className="invisible col-start-3 row-start-1 flex flex-col @xl:hidden">
      <span data-size={formatPercent(row.rate)} className={cn(SIZER, "text-body font-semibold tabular-nums")} />
      <span data-size={`${row.hits}/${row.total}`} className={cn(SIZER, "text-label tabular-nums")} />
    </span>
  );
}

function HitRate({ row }: { row: BoardRow }) {
  if (row.rate === null || row.hits === null || row.total === null) return null;
  return (
    <span className="flex shrink-0 flex-col items-center @max-xl:self-start @xl:col-start-5 @xl:row-start-1">
      <span className={cn("text-body font-semibold tabular-nums", rateToneClass(row.rate))}>{formatPercent(row.rate)}</span>
      <span className="text-label text-fg-muted tabular-nums">
        {row.hits}/{row.total}
      </span>
    </span>
  );
}

function LinePrice({ row }: { row: BoardRow }) {
  if (row.line === null || !row.stat) return null;
  return (
    <span className="flex shrink-0 flex-col items-center @xl:col-start-4 @xl:row-start-1">
      <span className="text-body font-semibold whitespace-nowrap text-fg tabular-nums">{rowLineLabel(row)}</span>
      {row.overPrice !== null ? <span className="text-label whitespace-nowrap text-fg-muted tabular-nums">{formatOdds(row.overPrice)}</span> : null}
    </span>
  );
}

function Defense({ row }: { row: BoardRow }) {
  if (row.defenseRank === null) return null;
  const tone = defenseTone(row.defenseRank);
  return (
    <span className={cn("shrink-0 text-center text-body font-semibold tabular-nums @xl:col-start-6 @xl:row-start-1", tone === "good" ? "text-good-fg" : tone === "bad" ? "text-bad-fg" : "text-fg")}>
      #{row.defenseRank}
    </span>
  );
}
