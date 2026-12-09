"use client";

import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { cn } from "@/lib/cn";
import { formatPercent, formatSigned } from "@/lib/format";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { sliceAverage } from "@/lib/research/broadcast/propLog";
import { STAT_FAMILIES } from "@/lib/research/stats";

interface Cell {
  text: string;
  /** Shown after the text in brackets, or under it on a Studio phone. */
  sub?: string;
}

interface StatRow {
  label: string;
  a: Cell;
  b: Cell;
  delta: string;
}

/** Points, rebounds, assists, the line and the hit rate, A against B. */
export function CourtDeltaStats({ playerA, playerB }: { playerA: BroadcastPropPlayer; playerB: BroadcastPropPlayer }) {
  const look = usePhoneLook();
  const rows = statRows(playerA, playerB);
  if (rows.length === 0) return null;
  const columns = cn("grid grid-cols-4", touchClass(look, "max-sm:grid-cols-[2.75rem_repeat(3,minmax(0,1fr))]"));
  const value = cn("px-2 text-right", touchClass(look, "max-sm:whitespace-nowrap"));
  return (
    <div className="mt-4 text-label tabular-nums">
      <div className={cn(columns, "py-1 text-caption text-fg-muted")}>
        <span className="px-2" />
        <span className="px-2 text-right">A</span>
        <span className="px-2 text-right">B</span>
        <span className="px-2 text-right">Δ</span>
      </div>
      {rows.map((row) => (
        <div key={row.label} className={cn(columns, "py-1.5 text-fg")}>
          <span className="px-2 text-fg-muted">{row.label}</span>
          <span className={cn(value, "text-away")}>
            <CellText cell={row.a} stacked={look === "studio"} />
          </span>
          <span className={cn(value, "text-good-pale")}>
            <CellText cell={row.b} stacked={look === "studio"} />
          </span>
          <span className={cn(value, "text-fg")}>{row.delta}</span>
        </div>
      ))}
    </div>
  );
}

function CellText({ cell, stacked }: { cell: Cell; stacked: boolean }) {
  if (!cell.sub) return cell.text;
  if (!stacked) return `${cell.text} (${cell.sub})`;
  return (
    <>
      {cell.text}
      <span className="max-sm:hidden"> ({cell.sub})</span>
      <span className="block text-caption text-fg-muted sm:hidden">{cell.sub}</span>
    </>
  );
}

function statRows(a: BroadcastPropPlayer, b: BroadcastPropPlayer): StatRow[] {
  const rows: StatRow[] = [];
  (["pts", "reb", "ast"] as const).forEach((key) => {
    const left = sliceAverage(a.log.map((game) => game[key]));
    const right = sliceAverage(b.log.map((game) => game[key]));
    if (left === null || right === null) return;
    rows.push({ label: key.toUpperCase(), a: { text: left.toFixed(1) }, b: { text: right.toFixed(1) }, delta: formatSigned(left - right, 1) });
  });
  if (a.prop && b.prop) {
    rows.push({
      label: "Line",
      a: { text: `O ${a.prop.line} ${STAT_FAMILIES[a.prop.stat].shortLabel}` },
      b: { text: `O ${b.prop.line} ${STAT_FAMILIES[b.prop.stat].shortLabel}` },
      delta: a.prop.stat === b.prop.stat ? formatSigned(a.prop.line - b.prop.line, 1) : "—",
    });
  }
  if (a.hits && b.hits && a.hits.total > 0 && b.hits.total > 0) {
    const left = a.hits.hits / a.hits.total;
    const right = b.hits.hits / b.hits.total;
    rows.push({
      label: "HIT",
      a: { text: `${a.hits.hits}/${a.hits.total}`, sub: formatPercent(left) },
      b: { text: `${b.hits.hits}/${b.hits.total}`, sub: formatPercent(right) },
      delta: formatSigned((left - right) * 100, 1),
    });
  }
  return rows;
}
