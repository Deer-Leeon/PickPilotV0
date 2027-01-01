import { cn } from "@/lib/cn";
import type { BoardBar } from "@/lib/research/broadcast/playerBoard";

const HEIGHT = 28;
const WIDTH = 6;
const STEP = 8;
/** Past this many bars they thin out, so the drawing keeps about one width. */
const ROOMY = 10;
const WIDEST = 120;

const TONES = [
  { hit: 1, className: "stroke-good" },
  { hit: 0, className: "stroke-bad" },
  { hit: null, className: "stroke-fg-subtle" },
] as const;

/** One stroke per game, with round ends. The shortest is a dot, so a zero still shows as a game. */
function strokes(bars: readonly BoardBar[], hit: BoardBar[1], step: number, width: number): string {
  const round = (value: number) => Math.round(value * 10) / 10;
  return bars
    .map(([share, result], index) => (result === hit ? `M${round(index * step + width / 2)} ${round(HEIGHT - width / 2)}V${round(HEIGHT + width / 2 - Math.max(share * HEIGHT, width))}` : ""))
    .join("");
}

/** The sample as one small drawing: green over the line, red not, grey when no line was posted. */
export function BoardBars({ bars, className }: { bars: readonly BoardBar[]; className?: string }) {
  if (bars.length === 0) return null;
  const step = bars.length > ROOMY ? Math.max(WIDEST / bars.length, 5) : STEP;
  const width = bars.length > ROOMY ? Math.min(WIDTH, step * 0.7) : WIDTH;
  const across = bars.length * step - (step - width);
  return (
    <svg aria-hidden="true" width={across} height={HEIGHT} viewBox={`0 0 ${across} ${HEIGHT}`} fill="none" strokeWidth={width} strokeLinecap="round" className={cn("max-w-full", className)}>
      {TONES.map((tone) => {
        const d = strokes(bars, tone.hit, step, width);
        return d ? <path key={tone.className} d={d} className={tone.className} /> : null;
      })}
    </svg>
  );
}
