import { useId, type MouseEvent } from "react";
import type { Team } from "@/data/types";
import { nearestPoint } from "@/lib/research/studio/liveSummary";
import { periodLabel, type LiveLeadPoint, type LiveRun, type PeriodKind } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";

const WIDTH = 640;
const HEIGHT = 208;
const PAD_X = 12;
/** Room over the plot for the biggest run's label. */
const PAD_TOP = 46;
const PAD_BOTTOM = 14;
const MID = PAD_TOP + (HEIGHT - PAD_TOP - PAD_BOTTOM) / 2;
const HALF = MID - PAD_TOP;

function fixed(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * The lead from the selected player's club's side, from the tip to the
 * playhead: green above the tie line while his club leads, red below while
 * the other club leads. Only the playhead keeps a dot. The biggest run is
 * banded and labelled. A click picks the scoring play nearest in time.
 */
export function GameLeadChart({
  club,
  opponent,
  points,
  run,
  playhead,
  kind,
  onPick,
}: {
  club: Team;
  opponent: Team;
  /** Positive while his club leads. */
  points: readonly LiveLeadPoint[];
  run: LiveRun | null;
  playhead: number | null;
  kind: PeriodKind;
  onPick: (order: number) => void;
}) {
  const clip = useId();
  const last = points[points.length - 1];
  const maxElapsed = Math.max(last?.elapsed ?? 1, 1);
  const maxMargin = Math.max(8, ...points.map((point) => Math.abs(point.margin)));
  const xOf = (elapsed: number) => fixed(PAD_X + (elapsed / maxElapsed) * (WIDTH - PAD_X * 2));
  const yOf = (margin: number) => fixed(MID - (margin / maxMargin) * HALF);
  const line = points.map((point) => `${xOf(point.elapsed)},${yOf(point.margin)}`).join(" ");
  const area = last ? `${line} ${xOf(last.elapsed)},${MID} ${xOf(0)},${MID}` : "";
  const head = points.find((point) => point.order === playhead) ?? last;
  const runStart = run ? points.find((point) => point.order === run.startOrder) : undefined;
  const runEnd = run ? points.find((point) => point.order === run.endOrder) : undefined;
  const pick = (event: MouseEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    const elapsed = ((event.clientX - box.left) / box.width) * maxElapsed;
    const point = nearestPoint(points.slice(1), elapsed);
    if (point) onPick(point.order);
  };
  return (
    <div>
      <p className={fieldLabel}>Lead</p>
      {points.length <= 1 ? (
        <p className="mt-2 text-body text-fg-muted">No scoring plays yet.</p>
      ) : (
        <div className="relative mt-2 rounded-xl bg-inset p-2">
          {runStart && runEnd && run ? (
            <RunLabel x1={xOf(runStart.elapsed)} x2={xOf(runEnd.elapsed)} label={`${run.team} ${run.label} · ${periodLabel(run.period, kind)}`} />
          ) : null}
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="aspect-[640/208] w-full" role="img" aria-label={`Lead chart, ${club.abbr} above the line`}>
            <defs>
              <clipPath id={`${clip}-above`}>
                <rect x="0" y="0" width={WIDTH} height={MID} />
              </clipPath>
              <clipPath id={`${clip}-below`}>
                <rect x="0" y={MID} width={WIDTH} height={HEIGHT - MID} />
              </clipPath>
            </defs>
            {runStart && runEnd ? (
              <rect
                x={xOf(runStart.elapsed)}
                y={PAD_TOP}
                width={Math.max(xOf(runEnd.elapsed) - xOf(runStart.elapsed), 2)}
                height={HEIGHT - PAD_TOP - PAD_BOTTOM}
                className="fill-tint"
              />
            ) : null}
            <polygon points={area} clipPath={`url(#${clip}-above)`} className="fill-good" fillOpacity="0.28" />
            <polygon points={area} clipPath={`url(#${clip}-below)`} className="fill-bad" fillOpacity="0.28" />
            <line x1={PAD_X} y1={MID} x2={WIDTH - PAD_X} y2={MID} stroke="#4b5563" strokeWidth="1.5" />
            <polyline points={line} fill="none" stroke="#f8fafc" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {head ? (
              <>
                <line x1={xOf(head.elapsed)} y1={PAD_TOP} x2={xOf(head.elapsed)} y2={HEIGHT - PAD_BOTTOM} stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="4 4" />
                <circle cx={xOf(head.elapsed)} cy={yOf(head.margin)} r="6" className={head.margin >= 0 ? "fill-good" : "fill-bad"} stroke="#f8fafc" strokeWidth="2" />
              </>
            ) : null}
            <rect x={PAD_X} y={PAD_TOP} width={WIDTH - PAD_X * 2} height={HEIGHT - PAD_TOP - PAD_BOTTOM} fill="transparent" className="cursor-pointer" onClick={pick} />
          </svg>
          <p className="mt-1 text-caption text-fg-muted">
            Above the line, {club.abbr} leads. Below, {opponent.abbr} leads.
          </p>
        </div>
      )}
    </div>
  );
}

/** The biggest run's label over its band, in page type so it does not grow with the chart. It stays inside at either edge. */
function RunLabel({ x1, x2, label }: { x1: number; x2: number; label: string }) {
  const middle = (x1 + x2) / 2;
  const place =
    middle < WIDTH * 0.25
      ? { left: `${(Math.max(PAD_X, x1) / WIDTH) * 100}%` }
      : middle > WIDTH * 0.75
        ? { right: `${((WIDTH - Math.min(WIDTH - PAD_X, x2)) / WIDTH) * 100}%` }
        : { left: `${(middle / WIDTH) * 100}%`, transform: "translateX(-50%)" };
  return (
    <span className="pointer-events-none absolute top-2 mx-2 whitespace-nowrap text-caption font-semibold text-fg" style={place}>
      {label}
    </span>
  );
}
