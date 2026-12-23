"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { hitRateTone } from "@/lib/research/hitRate";
import { formatOdds } from "@/lib/research/odds";
import { defenseTone } from "@/lib/research/standOuts/splits";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatPropLine } from "@/lib/research/stats";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { BoardBars } from "./BoardBars";

const RATE_TONE = { good: "text-good-fg", warn: "text-warn-fg", bad: "text-bad-fg" } as const;

/** The photo, the name, then four even columns. The headings and the rows share it. */
export const BOARD_COLUMNS = "@3xl:grid-cols-[2.5rem_minmax(0,1fr)_repeat(4,8.25rem)]";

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

/**
 * One player on the stat the chip names. The parts are written once and
 * placed by the page's width: name and hit rate, then the line, then the
 * bars on a narrow page, and one line of columns from 48rem.
 */
export function PlayerBoardRow({ row, href, onSelect, onWarm }: { row: BoardRow; href: string; onSelect: () => void; onWarm: () => void }) {
  return (
    <li {...flashKey(standOutTargets.player(row.id))}>
      <a
        href={href}
        onClick={(event) => openPlayerClick(event, onSelect)}
        onPointerEnter={onWarm}
        onFocus={onWarm}
        aria-label={`Research ${row.name}`}
        className={cn("grid min-h-11 w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 py-2.5 text-left hover:bg-tint active:bg-tint", BOARD_COLUMNS)}
      >
        <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-10!" />
        <span className="min-w-0 @max-3xl:self-start">
          <span className="block text-body font-semibold text-balance text-fg">{row.name}</span>
          <span className="mt-0.5 block text-label text-balance text-fg-muted">
            {row.position} · {row.matchup}
            {row.out ? " · Out" : ""}
          </span>
        </span>
        <HitRate row={row} />
        {row.line !== null || row.defenseRank !== null ? (
          <span className="col-span-2 col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 @3xl:contents">
            <LinePrice row={row} />
            <Defense row={row} />
          </span>
        ) : null}
        <BoardBars bars={row.bars} className="col-span-2 col-start-2 @3xl:col-span-1 @3xl:col-start-3 @3xl:row-start-1 @3xl:justify-self-center" />
      </a>
    </li>
  );
}

function HitRate({ row }: { row: BoardRow }) {
  if (row.rate === null || row.hits === null || row.total === null) return null;
  return (
    <span className="flex shrink-0 flex-col items-center @max-3xl:self-start @3xl:col-start-5 @3xl:row-start-1">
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
    <span className="flex shrink-0 flex-col items-center @3xl:col-start-4 @3xl:row-start-1">
      <span className="text-body font-semibold whitespace-nowrap text-fg tabular-nums">{formatPropLine(row.line, row.stat)}</span>
      {row.overPrice !== null ? <span className="text-label whitespace-nowrap text-fg-muted tabular-nums">{formatOdds(row.overPrice)}</span> : null}
    </span>
  );
}

function Defense({ row }: { row: BoardRow }) {
  if (row.defenseRank === null) return null;
  const tone = defenseTone(row.defenseRank);
  return (
    <span className={cn("shrink-0 text-center text-body font-semibold tabular-nums @3xl:col-start-6 @3xl:row-start-1", tone === "good" ? "text-good-fg" : tone === "bad" ? "text-bad-fg" : "text-fg")}>
      #{row.defenseRank}
    </span>
  );
}
