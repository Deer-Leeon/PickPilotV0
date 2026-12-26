import { cn } from "@/lib/cn";
import { playShotPoints, type LivePlay } from "@/lib/research/studio/mockupLive";

/** Away–home after the play. Blank when the tape saved neither score. */
export function playScore(play: LivePlay): string {
  if (play.awayScore === null && play.homeScore === null) return "";
  return `${play.awayScore ?? "—"}–${play.homeScore ?? "—"}`;
}

/** The points a make scored. Blank when the play is not a make, so the column still lines up. */
export function GamePlayBits({ play, selected = false }: { play: LivePlay; selected?: boolean }) {
  const points = playShotPoints(play);
  return (
    <span
      data-fit
      className={cn(
        "inline-flex w-7 shrink-0 items-center text-caption font-medium leading-none tabular-nums sm:w-auto",
        selected ? "text-selected-fg" : "text-good-fg",
      )}
      aria-label={points === null ? undefined : `${points} points`}
    >
      {points === null ? "" : `+${points}`}
    </span>
  );
}
