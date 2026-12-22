import { ringArcs } from "@/lib/research/ring";

const RADIUS = 50;
const WIDTH = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = 60;
const GAP = 2;

/** One part of the ring. */
export interface RingPart {
  id: string;
  share: number;
  /** Chart colour: the ring is hand-drawn, so team hues are allowed here. */
  color: string;
  /** 1 when omitted. */
  opacity?: number;
}

/**
 * Shares of one ring, clockwise from the top in the order given.
 * The centre holds one figure and what it is, unless both are left out.
 */
export function SplitRing({
  parts,
  figure,
  caption,
  label,
}: {
  parts: readonly RingPart[];
  figure?: string;
  caption?: string;
  label: string;
}) {
  const arcs = ringArcs(
    parts.map((part) => part.share),
    CIRCUMFERENCE,
    GAP,
  );
  return (
    <div role="img" aria-label={label} className="relative size-28 shrink-0 @md:size-32">
      <svg viewBox="0 0 120 120" className="size-full" aria-hidden="true">
        <g transform={`rotate(-90 ${CENTER} ${CENTER})`}>
          {parts.map((part, index) => {
            const arc = arcs[index];
            return arc && arc.length > 0 ? (
              <circle
                key={part.id}
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                stroke={part.color}
                strokeOpacity={part.opacity}
                strokeWidth={WIDTH}
                strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
                strokeDashoffset={-arc.start}
              />
            ) : null;
          })}
        </g>
      </svg>
      {figure || caption ? (
        <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
          {figure ? <p className="text-name font-bold tabular-nums text-fg">{figure}</p> : null}
          {caption ? <p className="text-caption text-fg-subtle">{caption}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
