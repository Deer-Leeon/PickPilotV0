import type { BoardBar } from "@/lib/research/broadcast/playerBoard";

const HEIGHT = 28;
const WIDTH = 6;
const STEP = 8;

const TONES = [
  { hit: 1, className: "stroke-good" },
  { hit: 0, className: "stroke-bad" },
  { hit: null, className: "stroke-fg-subtle" },
] as const;

/** One stroke per game, with round ends. The shortest is a dot, so a zero still shows as a game. */
function strokes(bars: readonly BoardBar[], hit: BoardBar[1]): string {
  return bars.map(([share, result], index) => (result === hit ? `M${index * STEP + WIDTH / 2} ${HEIGHT - WIDTH / 2}V${Math.round(HEIGHT + WIDTH / 2 - Math.max(share * HEIGHT, WIDTH))}` : "")).join("");
}

/** The last ten as one small drawing: green over the line, red not, grey when no line was posted. */
export function BoardBars({ bars, className }: { bars: readonly BoardBar[]; className?: string }) {
  if (bars.length === 0) return null;
  const width = bars.length * STEP - (STEP - WIDTH);
  return (
    <svg aria-hidden="true" width={width} height={HEIGHT} fill="none" strokeWidth={WIDTH} strokeLinecap="round" className={className}>
      {TONES.map((tone) => {
        const d = strokes(bars, tone.hit);
        return d ? <path key={tone.className} d={d} className={tone.className} /> : null;
      })}
    </svg>
  );
}
