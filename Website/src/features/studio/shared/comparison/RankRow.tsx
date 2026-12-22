import type { ReactNode } from "react";
import type { RankedValue } from "@/data/types";
import { formatAverage } from "@/lib/format";
import { fieldLabel } from "../styles";

/** Below 384px of the card the name takes its own line over the figures and the bar. */
const ROW = "grid grid-cols-[minmax(0,1fr)_minmax(3rem,1fr)_minmax(0,1fr)] items-center gap-x-3 @sm:grid-cols-[5rem_minmax(0,1fr)_minmax(3rem,1.25fr)_minmax(0,1fr)]";

/** The column names over a stack of rank rows. */
export function RankHeader({ left, right }: { left: string; right: string }) {
  return (
    <div className={`mb-2 ${ROW} ${fieldLabel}`}>
      <span className="hidden @sm:block" />
      <span className="text-right">{left}</span>
      <span />
      <span>{right}</span>
    </div>
  );
}

/** Which side is better and how far, as a share of the half bar. */
export interface CompareEdge {
  side: "left" | "right";
  width: number;
}

/** One stat for two sides, figures already written, with a bar from the middle toward the better side. */
export function CompareRow({
  label,
  left,
  right,
  edge,
  leftColor,
  rightColor,
}: {
  label: string;
  left: ReactNode;
  right: ReactNode;
  edge: CompareEdge | null;
  leftColor: string;
  rightColor: string;
}) {
  return (
    <div className={`${ROW} gap-y-1 text-body tabular-nums @sm:gap-y-0`}>
      <span className="col-span-3 text-label text-fg-muted @sm:col-span-1">{label}</span>
      <span className="text-right whitespace-nowrap text-fg">{left}</span>
      <div className="relative h-2 rounded-full bg-inset">
        {edge ? (
          <span
            className="absolute top-0 h-full rounded-full"
            style={{
              width: `${edge.width / 2}%`,
              background: edge.side === "left" ? leftColor : rightColor,
              ...(edge.side === "left" ? { right: "50%" } : { left: "50%" }),
            }}
          />
        ) : null}
      </div>
      <span className="whitespace-nowrap text-fg">{right}</span>
    </div>
  );
}

/** One stat for two sides, with a bar from the middle toward the better league rank. */
export function RankRow({
  label,
  percent,
  left,
  right,
  edge,
  leftColor,
  rightColor,
}: {
  label: string;
  percent: boolean;
  left: RankedValue;
  right: RankedValue;
  edge: CompareEdge | null;
  leftColor: string;
  rightColor: string;
}) {
  return (
    <CompareRow
      label={label}
      left={
        <>
          {figure(left.value, percent)} <span className="text-fg-subtle">#{left.rank}</span>
        </>
      }
      right={
        <>
          <span className="text-fg-subtle">#{right.rank}</span> {figure(right.value, percent)}
        </>
      }
      edge={edge}
      leftColor={leftColor}
      rightColor={rightColor}
    />
  );
}

function figure(value: number, percent: boolean): string {
  return percent ? `${formatAverage(value)}%` : formatAverage(value);
}
