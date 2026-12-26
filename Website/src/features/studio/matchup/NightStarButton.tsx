"use client";

import { StarIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";
import { NIGHT_STRIP_PINS } from "@/lib/research/studio/nightStrip";
import { useNightPins } from "./useNightPins";

/** Stars the opened matchup. A night holds at most five starred games. */
export function NightStarButton({
  league,
  date,
  gameId,
  awayAbbr,
  homeAbbr,
}: {
  league: string;
  date: string;
  gameId: string;
  awayAbbr: string;
  homeAbbr: string;
}) {
  const pins = useNightPins(league, date);
  const on = pins.pinned(gameId);
  const full = !on && pins.ids.length >= NIGHT_STRIP_PINS;
  const matchup = `${awayAbbr} at ${homeAbbr}`;
  return (
    <button
      type="button"
      data-night-star=""
      aria-pressed={on}
      disabled={full}
      aria-label={on ? `Unstar ${matchup}` : full ? `${matchup}: this night already has five starred games` : `Star ${matchup}`}
      onClick={() => pins.toggle(gameId)}
      className={cn(
        "tap-target flex min-h-11 min-w-11 items-center justify-center rounded-lg outline-none hover:bg-raised active:bg-raised focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40",
        on ? "text-fg" : "text-fg-muted",
      )}
    >
      <StarIcon className="size-5" fill={on ? "currentColor" : "none"} />
    </button>
  );
}
