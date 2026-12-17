"use client";

import type { CSSProperties } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { BOARD_CATS, rowForCategory, type BoardBar, type BoardRow } from "@/lib/research/broadcast/playerBoard";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { hitRateTone } from "@/lib/research/hitRate";
import { formatOdds } from "@/lib/research/odds";
import { defenseTone } from "@/lib/research/standOuts/splits";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatPropLine } from "@/lib/research/stats";
import { openPlayerClick } from "@/lib/openPlayerClick";

const RATE_TONE = { good: "text-good-fg", warn: "text-warn-fg", bad: "text-bad-fg" } as const;

export const WIDE = "hidden @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_repeat(4,7.5rem)] @3xl:items-center @3xl:gap-x-6";

/** One of the headshots above the list, on the stat that strip belongs to. */
export function Performer({ row, href, onSelect }: { row: BoardRow; href: string; onSelect: () => void }) {
  return (
    <a
      href={href}
      onClick={(event) => openPlayerClick(event, onSelect)}
      aria-label={`Research ${row.name}`}
      className="flex h-full w-36 flex-col items-start gap-2 rounded-xl bg-card p-3 text-left hover:bg-raised active:bg-raised"
    >
      <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-14!" />
      <span className="text-body font-semibold text-balance text-fg">{row.name}</span>
      {row.line !== null && row.stat ? <span className="text-label whitespace-nowrap text-fg-muted">{formatPropLine(row.line, row.stat)}</span> : null}
      {row.rate !== null ? <span className={cn("text-name font-semibold tabular-nums", RATE_TONE[hitRateTone(row.rate)])}>{formatPercent(row.rate)}</span> : null}
    </a>
  );
}

/** One player, with a view for every chip. The chip that is checked is the one on screen. */
export function PlayerBoardRow({ row, href, onSelect, style }: { row: BoardRow; href: string; onSelect: () => void; style: CSSProperties }) {
  return (
    <li className="board-row" style={style} {...flashKey(standOutTargets.player(row.id))}>
      <a
        href={href}
        onClick={(event) => openPlayerClick(event, onSelect)}
        aria-label={`Research ${row.name}`}
        className="flex min-h-11 w-full items-center px-3 py-2.5 text-left hover:bg-tint active:bg-tint"
      >
        {BOARD_CATS.map((cat) => (
          <span key={cat} className="board-view" data-stat={cat}>
            <RowBody row={rowForCategory(row, cat)} />
          </span>
        ))}
      </a>
    </li>
  );
}

function RowBody({ row }: { row: BoardRow }) {
  return (
    <>
      <span className="grid w-full grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 @3xl:hidden">
        <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-10!" />
        <span className="flex min-w-0 items-start gap-3">
          <Who row={row} />
          <HitRate row={row} />
        </span>
        {row.line !== null || row.defenseRank !== null ? (
          <span className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <LinePrice row={row} />
            <Defense row={row} />
          </span>
        ) : null}
        {row.bars.length > 0 ? (
          <span className="col-start-2">
            <BoardBars bars={row.bars} />
          </span>
        ) : null}
      </span>
      <span className={cn("min-w-0 flex-1", WIDE)}>
        <span className="flex min-w-0 items-center gap-3">
          <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-10!" />
          <Who row={row} />
        </span>
        <span className="justify-self-center">
          <BoardBars bars={row.bars} />
        </span>
        <span className="justify-self-center">
          <LinePrice row={row} />
        </span>
        <span className="justify-self-center">
          <HitRate row={row} />
        </span>
        <span className="justify-self-center">
          <Defense row={row} />
        </span>
      </span>
    </>
  );
}

function Who({ row }: { row: BoardRow }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-body font-semibold text-balance text-fg">{row.name}</span>
      <span className="mt-0.5 block text-label text-balance text-fg-muted">
        {row.position} · {row.matchup}
        {row.out ? " · Out" : ""}
      </span>
    </span>
  );
}

function HitRate({ row }: { row: BoardRow }) {
  if (row.rate === null || row.hits === null || row.total === null) return null;
  return (
    <span className="flex shrink-0 flex-col items-center">
      <span className={cn("text-body font-semibold tabular-nums", RATE_TONE[hitRateTone(row.rate)])}>{formatPercent(row.rate)}</span>
      <span className="text-label text-fg-muted tabular-nums">
        {row.hits}/{row.total}
      </span>
    </span>
  );
}

function LinePrice({ row }: { row: BoardRow }) {
  if (row.line === null || !row.stat) return null;
  return (
    <span className="flex shrink-0 flex-col items-center">
      <span className="text-body font-semibold whitespace-nowrap text-fg tabular-nums">{formatPropLine(row.line, row.stat)}</span>
      {row.overPrice !== null ? <span className="text-label whitespace-nowrap text-fg-muted tabular-nums">{formatOdds(row.overPrice)}</span> : null}
    </span>
  );
}

function Defense({ row }: { row: BoardRow }) {
  if (row.defenseRank === null) return null;
  const tone = defenseTone(row.defenseRank);
  return (
    <span className={cn("shrink-0 text-center text-body font-semibold tabular-nums", tone === "good" ? "text-good-fg" : tone === "bad" ? "text-bad-fg" : "text-fg")}>
      #{row.defenseRank}
    </span>
  );
}

function BoardBars({ bars }: { bars: readonly BoardBar[] }) {
  if (bars.length === 0) return null;
  return (
    <span aria-hidden="true" className="flex h-7 items-end gap-0.5">
      {bars.map((bar) => (
        <span key={bar.id} className="flex h-full w-1.5 items-end">
          <span
            className={cn("block w-full rounded-sm", bar.hit === null ? "bg-fg-subtle" : bar.hit ? "bg-good" : "bg-bad")}
            style={{ height: `${Math.max(bar.share * 100, 12)}%` }}
          />
        </span>
      ))}
    </span>
  );
}
