import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import type { Team } from "@/data/types";
import type { LivePlay } from "@/lib/research/studio/mockupLive";
import { GamePlayBits, playScore } from "./GamePlayBits";

function clubOf(abbr: string | null, away: Team, home: Team): Team | null {
  if (abbr === away.abbr) return away;
  if (abbr === home.abbr) return home;
  return null;
}

/** One play: clock, club logo, points on a make, the play, and the score, all on one line. */
export function GamePlayRow({
  play,
  away,
  home,
  selected,
  onPick,
}: {
  play: LivePlay;
  away: Team;
  home: Team;
  selected: boolean;
  onPick: (order: number) => void;
}) {
  const score = playScore(play);
  const club = clubOf(play.team, away, home);
  const muted = selected ? "text-selected-fg" : "text-fg-muted";
  return (
    <button
      type="button"
      data-play={play.order}
      onClick={() => onPick(play.order)}
      className={cn(
        "tap-target w-full rounded-lg px-2 py-1.5 text-left",
        "max-sm:flex max-sm:min-h-11 max-sm:flex-col max-sm:items-stretch max-sm:gap-1",
        "sm:grid sm:grid-cols-[3rem_2.5rem_1.75rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-2",
        selected ? "bg-selected text-selected-fg" : "bg-raised text-fg hover:bg-tint active:bg-tint",
      )}
    >
      <span className="flex w-full items-center gap-2 sm:contents">
        <span data-fit className={cn("w-12 shrink-0 text-caption leading-none tabular-nums sm:w-auto", muted)}>
          {play.clock ?? "—"}
        </span>
        {club ? (
          <TeamLogo team={club} className="size-10!" />
        ) : (
          <span className="size-10 shrink-0" aria-hidden="true" />
        )}
        <GamePlayBits play={play} selected={selected} />
        {score ? (
          <span data-fit className={cn("ml-auto shrink-0 text-caption leading-none tabular-nums sm:order-last sm:ml-0", muted)}>
            {score}
          </span>
        ) : (
          <span className="sm:order-last" />
        )}
      </span>
      <span className="min-w-0 wrap-break-word text-body leading-snug">{play.text}</span>
    </button>
  );
}
