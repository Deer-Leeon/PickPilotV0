import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatAverage, formatMonthDay } from "@/lib/format";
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
}

/** A points sentence and its games, lined up the same way in both columns. */
export function PointsResultList({ label, sentence, rows }: { label: string; sentence: ReactNode; rows: readonly PointsResultRow[] }) {
  return (
    <section className="w-full min-w-0 @xl:flex-1" aria-label={label}>
      <p className="text-body break-words text-fg-muted">{sentence}</p>
      <ul className="mt-3 grid w-full grid-cols-[auto_minmax(0,1fr)_3.5rem_3.5rem] items-center gap-x-3 gap-y-2.5">
        {rows.map((row) => (
          <li key={row.key} className="contents">
            {row.mark}
            <div className="min-w-0">
              <p className="text-body break-words text-fg">{row.title}</p>
              <p className="text-caption text-fg-muted">{row.caption}</p>
            </div>
            <p className="text-right text-body tabular-nums whitespace-nowrap text-fg">{formatAverage(row.line)}</p>
            <p className={cn("text-right text-label whitespace-nowrap", resultClass(row.result))}>{RESULT_LABEL[row.result]}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
