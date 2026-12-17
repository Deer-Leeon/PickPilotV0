"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatAverage, formatMonthDay } from "@/lib/format";
import { openPlayerClick } from "@/lib/openPlayerClick";
import type { DefenseResult } from "@/lib/research/similar";

/** "Nov 10" from a game date. */
export function pointsNight(iso: string): string {
  const { month, day } = formatMonthDay(iso);
  return `${month} ${day}`;
}

const RESULT_LABEL: Record<DefenseResult, string> = { over: "Over", under: "Under", push: "Push" };

function resultClass(result: DefenseResult): string {
  if (result === "over") return "text-good-fg";
  if (result === "under") return "text-bad-fg";
  return "text-fg-muted";
}

export interface PointsResultRow {
  key: string;
  mark: ReactNode;
  title: string;
  caption: string;
  line: number;
  result: DefenseResult;
  /** When set, the whole row opens that player's page. */
  href?: string;
  onOpen?: () => void;
}

const COLUMNS = "grid w-full grid-cols-[auto_minmax(0,1fr)_3.5rem_3.5rem] items-center gap-x-3";

function RowCells({ row }: { row: PointsResultRow }) {
  return (
    <>
      {row.mark}
      <div className="min-w-0">
        <p className="text-body break-words text-fg">{row.title}</p>
        <p className="text-caption text-fg-muted">{row.caption}</p>
      </div>
      <p className="text-right text-body tabular-nums whitespace-nowrap text-fg">{formatAverage(row.line)}</p>
      <p className={cn("text-right text-label whitespace-nowrap", resultClass(row.result))}>{RESULT_LABEL[row.result]}</p>
    </>
  );
}

/** A points sentence and its games, lined up the same way in both columns. */
export function PointsResultList({ label, sentence, rows }: { label: string; sentence: ReactNode; rows: readonly PointsResultRow[] }) {
  return (
    <section className="w-full min-w-0 @xl:flex-1" aria-label={label}>
      <p className="text-body break-words text-fg-muted">{sentence}</p>
      <ul className="mt-3 flex flex-col gap-1">
        {rows.map((row) => {
          const open = row.onOpen;
          return (
            <li key={row.key}>
              {row.href ? (
                <a
                  href={row.href}
                  aria-label={`Research ${row.title}`}
                  onClick={open ? (event) => openPlayerClick(event, open) : undefined}
                  className={cn(COLUMNS, "rounded-lg py-1 hover:bg-raised/70 active:bg-raised/70 max-sm:min-h-11")}
                >
                  <RowCells row={row} />
                </a>
              ) : (
                <div className={cn(COLUMNS, "py-1")}>
                  <RowCells row={row} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
