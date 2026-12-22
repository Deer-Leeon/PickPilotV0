import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ShareBreakdownRow } from "@/lib/research/studio/scoringShare";
import { ShareDonut, shareSlices } from "./ShareDonut";

/**
 * The donut and the table that names every share. The donut sits above the
 * table in a narrow container and beside it from the container's `@md` up.
 */
export function ShareFigure({
  rows,
  statLabel,
  selectedId,
  tag,
  caption,
}: {
  rows: readonly ShareBreakdownRow[];
  /** "PTS", "REB", "AST" or "3PM": the column heads. */
  statLabel: string;
  /** A row drawn filled, such as the gallery's chosen player. */
  selectedId?: string;
  /** A short label after a name, such as his spot in the lineup. */
  tag?: (id: string) => string | null;
  caption?: ReactNode;
}) {
  const slices = shareSlices(rows);
  const summary = rows.map((row) => `${row.name} ${row.share}%`).join(", ");
  return (
    <div>
      <div className="flex flex-col items-center gap-5 @md:flex-row @md:items-center">
        <ShareDonut slices={slices} label={summary} />
        <div className="w-full min-w-0 @md:flex-1">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 px-2 text-caption font-medium text-fg-subtle">
            <span />
            <span>Player</span>
            <span className="text-right">{statLabel}</span>
            <span className="text-right whitespace-nowrap">% of {statLabel}</span>
          </div>
          <ul className="mt-1">
            {rows.map((row, index) => {
              const selected = row.id !== null && row.id === selectedId;
              const label = row.id && tag ? tag(row.id) : null;
              return (
                <li
                  key={row.id ?? "rest"}
                  className={cn(
                    "grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 rounded-md px-2 py-1 text-body",
                    selected && "bg-selected text-selected-fg",
                  )}
                >
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: slices[index]?.color }} />
                  <span className="min-w-0 text-balance">
                    <span data-fit="name">{row.name}</span>
                    {label ? <span className={cn("ml-2 text-caption", selected ? "text-selected-fg" : "text-fg-subtle")}>{label}</span> : null}
                  </span>
                  <span className="shrink-0 text-right font-semibold tabular-nums">{count(row.total)}</span>
                  <span className="shrink-0 text-right font-semibold tabular-nums whitespace-nowrap">{row.share}%</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {caption}
    </div>
  );
}

function count(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
