import type { CSSProperties } from "react";
import { withAlpha } from "@/lib/color";

/**
 * A long falloff, with several stops so the colour eases out instead of
 * stepping. `t` runs from 0 at the bright edge to 1 where it is gone.
 */
function bloom(color: string, peak: number, shape: string): string {
  const stops = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1].map((t) => {
    const alpha = peak * (1 - t) ** 1.7;
    return `${withAlpha(color, Number(alpha.toFixed(3)))} ${(t * 100).toFixed(0)}%`;
  });
  return `radial-gradient(${shape}, ${stops.join(", ")})`;
}

/** A short fade that stays with the name and is gone before the open space ahead of the prices. */
function rowFade(color: string): string {
  const peak = 0.3;
  const stops = [0, 0.18, 0.38, 0.58, 0.78, 1].map((t) => {
    const alpha = peak * (1 - t) ** 1.5;
    return `${withAlpha(color, Number(alpha.toFixed(3)))} ${(t * 100).toFixed(0)}%`;
  });
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

/** A fade down a column, strongest at the club's name and quieter toward the last five. */
function columnFade(color: string): string {
  const peak = 0.34;
  const stops = [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1].map((t) => {
    const alpha = peak * (1 - t) ** 1.35;
    return `${withAlpha(color, Number(alpha.toFixed(3)))} ${(t * 100).toFixed(0)}%`;
  });
  return `linear-gradient(180deg, ${stops.join(", ")})`;
}

/**
 * A quiet bloom of one team's colour behind a row, the same idea as the glow
 * on each half of the court. It eases out before the prices. `quiet` is for a
 * row in a long list, so the page does not turn into a wall of colour. `bleed`
 * starts the colour at the card's edge, under the row's padding. `row` is the
 * odds line: one even fade across the name, not a spotlight. `hint` is the
 * small mark behind a score in the header. `column` fills a team column and
 * fades the colour downward.
 */
export function TeamWash({
  color,
  quiet = false,
  hint = false,
  bleed = false,
  row = false,
  column = false,
}: {
  color: string;
  quiet?: boolean;
  hint?: boolean;
  bleed?: boolean;
  row?: boolean;
  column?: boolean;
}) {
  const lift = hint ? "0.05rem" : quiet ? "0.15rem" : "0.6rem";
  const rowEdge = "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)";
  const style: CSSProperties = column
    ? {
        inset: 0,
        backgroundImage: columnFade(color),
      }
    : row
    ? {
        backgroundImage: rowFade(color),
        left: bleed ? "-1.25rem" : 0,
        width: bleed ? "14rem" : "12.5rem",
        top: "-0.375rem",
        bottom: "-0.375rem",
        maskImage: rowEdge,
        WebkitMaskImage: rowEdge,
      }
    : {
        backgroundImage: bloom(
          color,
          hint ? 0.07 : quiet ? 0.16 : 0.5,
          hint ? "ellipse 5.5rem 1.4rem at 0% 50%" : quiet ? "ellipse 9rem 2.2rem at 0% 50%" : "ellipse 22rem 3.6rem at 0% 50%",
        ),
        left: bleed ? "-1.25rem" : 0,
        width: hint ? "min(7rem, 100%)" : bleed ? "min(26rem, calc(100% + 1.25rem))" : quiet ? "min(12rem, 100%)" : "min(24rem, 100%)",
        top: `-${lift}`,
        bottom: `-${lift}`,
        filter: hint ? "blur(4px)" : quiet ? "blur(6px)" : "blur(10px)",
      };
  return <span aria-hidden="true" className="pointer-events-none absolute -z-10" style={style} />;
}

/**
 * Both teams at once, as the court does: one glow from the left, one from the
 * right. `band` fades the glow downward, for a wash across the top of a page.
 */
export function MatchupWash({ away, home, band = false }: { away: string; home: string; band?: boolean }) {
  const fade = "linear-gradient(to bottom, black 0%, black 18%, transparent 100%)";
  const style: CSSProperties = {
    backgroundImage: [bloom(away, 0.38, "ellipse 52% 90% at 14% 40%"), bloom(home, 0.38, "ellipse 52% 90% at 86% 40%")].join(", "),
    filter: "blur(12px)",
    maskImage: band ? fade : undefined,
    WebkitMaskImage: band ? fade : undefined,
  };
  return <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={style} />;
}
