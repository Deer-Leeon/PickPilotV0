import type { LivePlay, LiveShot } from "@/lib/research/studio/mockupLive";

const FLOOR = 470;
const COURT = "#12161F";
const LINE = "#F8FAFC";
const HALO = "#0B0E14";
const MAKE = "#34D399";
const MISS = "#F87171";
const ARC = "M 30 0 L 30 140 A 237.5 237.5 0 0 0 470 140 L 470 0";
const HASH_Y = [70, 80, 110, 140];

/** ESPN spots are feet, already folded onto one half, with the baseline at y = 0. */
function courtPoint(x: number, y: number): { x: number; y: number } {
  let cx = x;
  let cy = y;
  if (cy > 47) {
    cx = 50 - cx;
    cy = 94 - cy;
  }
  return {
    x: Math.min(50, Math.max(0, cx)) * 10,
    y: Math.min(47, Math.max(0, cy)) * 10,
  };
}

function shotLabel(shot: LiveShot, play: LivePlay | undefined): string {
  const who = shot.names[0] ?? shot.team ?? "Shot";
  const result = shot.made ? "make" : "miss";
  const clock = play?.clock ? ` ${play.clock}` : "";
  return `${who} ${result}${clock}`;
}

/** Makes and misses on a dark floor, so every mark stays readable. */
export function GameCourt({
  shots,
  selected,
  selectedPlay,
  onSelect,
}: {
  shots: readonly LiveShot[];
  selected: number | null;
  selectedPlay: LivePlay | null;
  onSelect: (order: number) => void;
}) {
  const drawn = [...shots].sort((a, b) => Number(a.order === selected) - Number(b.order === selected) || Number(a.current) - Number(b.current));
  return (
    <svg viewBox={`0 0 500 ${FLOOR}`} className="mx-auto aspect-[500/470] w-full max-w-[28rem]" role="img" aria-label="Shot chart">
      <rect width="500" height={FLOOR} fill={COURT} />
      <CourtLines />
      {drawn.map((shot) => {
        const point = courtPoint(shot.x, shot.y);
        const on = shot.order === selected;
        const r = on ? 8 : shot.current ? 6.5 : 5;
        return (
          <g key={shot.order} className="cursor-pointer" onClick={() => onSelect(shot.order)}>
            <circle cx={point.x} cy={point.y} r="14" fill="transparent" />
            {shot.made ? (
              <MakeMark x={point.x} y={point.y} r={r} selected={on} order={shot.order} />
            ) : (
              <MissMark x={point.x} y={point.y} r={r} selected={on} order={shot.order} />
            )}
            <title>{shotLabel(shot, shot.order === selected ? (selectedPlay ?? undefined) : undefined)}</title>
          </g>
        );
      })}
    </svg>
  );
}

function MakeMark({ x, y, r, selected, order }: { x: number; y: number; r: number; selected: boolean; order: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 2.2} fill={HALO} />
      <circle data-shot={order} cx={x} cy={y} r={r} fill={MAKE} stroke={selected ? LINE : MAKE} strokeWidth={selected ? 2.5 : 0} />
    </g>
  );
}

function MissMark({ x, y, r, selected, order }: { x: number; y: number; r: number; selected: boolean; order: number }) {
  const d = r * 0.85;
  return (
    <g>
      {selected ? <circle cx={x} cy={y} r={r + 3} fill="none" stroke={LINE} strokeWidth="2.5" /> : null}
      <path d={`M ${x - d} ${y - d} L ${x + d} ${y + d} M ${x + d} ${y - d} L ${x - d} ${y + d}`} fill="none" stroke={HALO} strokeWidth="5" strokeLinecap="round" />
      <path
        data-shot={order}
        d={`M ${x - d} ${y - d} L ${x + d} ${y + d} M ${x + d} ${y - d} L ${x - d} ${y + d}`}
        fill="none"
        stroke={MISS}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </g>
  );
}

function CourtLines() {
  return (
    <g pointerEvents="none" fill="none" stroke={LINE}>
      <g strokeWidth="2.5">
        <rect width="500" height={FLOOR} />
        <path d={ARC} />
      </g>
      <g strokeWidth="2">
        <path d="M 170 0 H 330 V 190 H 170 Z" />
        <path d="M 190 190 A 60 60 0 0 1 310 190" />
        <path d="M 190 190 A 60 60 0 0 0 310 190" strokeDasharray="6 6" />
        <path d="M 210 52.5 A 40 40 0 0 0 290 52.5" />
        <line x1="220" y1="40" x2="280" y2="40" />
        <circle cx="250" cy="52.5" r="7.5" />
        <line x1="0" y1={FLOOR} x2="500" y2={FLOOR} />
        {HASH_Y.map((y) => (
          <g key={y}>
            <line x1="170" y1={y} x2="178" y2={y} />
            <line x1="330" y1={y} x2="322" y2={y} />
          </g>
        ))}
      </g>
    </g>
  );
}
