import { useId, type MouseEvent } from "react";
import type { Team } from "@/data/types";
import { nearestPoint } from "@/lib/research/studio/liveSummary";
import { periodLabel, periodStarts, type LiveLeadPoint, type LiveRun, type PeriodKind } from "@/lib/research/studio/mockupLive";
import { matchupAccents } from "../../../shared/teamAccent";
import { fieldLabel } from "../../../shared/styles";
import { BasketballMarkAt } from "./BasketballMark";

const WIDTH = 640;
const HEIGHT = 220;
const PAD_X = 16;
/** Room over the plot for the biggest run's label. */
const PAD_TOP = 42;
const PAD_BOTTOM = 28;
const MID = PAD_TOP + (HEIGHT - PAD_TOP - PAD_BOTTOM) / 2;
const HALF = MID - PAD_TOP;
const BALL = 10;

function fixed(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * The lead from the selected player's club's side, from the tip to the
 * playhead. The fill uses the same pair of colours as Odds: when the two
 * clubs are too alike, the home club turns grey. A basketball marks the
 * playhead. The biggest run is banded and labelled. A click picks the
 * scoring play nearest in time.
 */
export function GameLeadChart({
  club,
  opponent,
  away,
  home,
  points,
  run,
  playhead,
  kind,
  onPick,
}: {
  club: Team;
  opponent: Team;
  away: Team;
  home: Team;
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
  const colors = matchupAccents(away, home);
  const clubColor = club.abbr === away.abbr ? colors.away : colors.home;
  const opponentColor = opponent.abbr === away.abbr ? colors.away : colors.home;
  const ballColor = !head || head.margin === 0 ? "#E87722" : head.margin > 0 ? clubColor : opponentColor;
  const marks = periodStarts(kind, maxElapsed);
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
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="aspect-[640/220] w-full text-fg" role="img" aria-label={`Lead chart, ${club.abbr} above the line`}>
            <defs>
              <clipPath id={`${clip}-above`}>
                <rect x="0" y="0" width={WIDTH} height={MID} />
              </clipPath>
              <clipPath id={`${clip}-below`}>
                <rect x="0" y={MID} width={WIDTH} height={HEIGHT - MID} />
              </clipPath>
            </defs>
            {marks.map((mark) =>
              mark.elapsed === 0 ? null : (
                <line
                  key={mark.period}
                  x1={xOf(mark.elapsed)}
                  y1={PAD_TOP}
                  x2={xOf(mark.elapsed)}
                  y2={HEIGHT - PAD_BOTTOM}
                  className="text-fg-faint"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeOpacity="0.55"
                />
              ),
            )}
            {runStart && runEnd ? (
              <rect
                x={xOf(runStart.elapsed)}
                y={PAD_TOP}
                width={Math.max(xOf(runEnd.elapsed) - xOf(runStart.elapsed), 2)}
                height={HEIGHT - PAD_TOP - PAD_BOTTOM}
                className="fill-tint"
              />
            ) : null}
            <polygon points={area} clipPath={`url(#${clip}-above)`} fill={clubColor} fillOpacity="0.5" />
            <polygon points={area} clipPath={`url(#${clip}-below)`} fill={opponentColor} fillOpacity="0.5" />
            <line x1={PAD_X} y1={MID} x2={WIDTH - PAD_X} y2={MID} className="text-fg-faint" stroke="currentColor" strokeWidth="1.25" />
            <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {head ? (
              <>
                <line
                  x1={xOf(head.elapsed)}
                  y1={PAD_TOP}
                  x2={xOf(head.elapsed)}
                  y2={HEIGHT - PAD_BOTTOM}
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeDasharray="3 4"
                  strokeOpacity="0.55"
                />
                <BasketballMarkAt x={xOf(head.elapsed)} y={yOf(head.margin)} r={BALL} color={ballColor} />
              </>
            ) : null}
            {marks.map((mark) => (
              <text
                key={`label-${mark.period}`}
                x={xOf(mark.elapsed)}
                y={HEIGHT - 8}
                textAnchor={mark.elapsed === 0 ? "start" : mark.elapsed >= maxElapsed - 1 ? "end" : "middle"}
                className="fill-fg-muted"
                fontSize="11"
              >
                {mark.label}
              </text>
            ))}
            <rect x={PAD_X} y={PAD_TOP} width={WIDTH - PAD_X * 2} height={HEIGHT - PAD_TOP - PAD_BOTTOM} fill="transparent" className="cursor-pointer" onClick={pick} />
          </svg>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: clubColor }} />
              Above the line, {club.abbr} leads
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: opponentColor }} />
              Below, {opponent.abbr} leads
            </span>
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
