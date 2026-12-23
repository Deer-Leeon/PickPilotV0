"use client";

import { cn } from "@/lib/cn";
import { dataAge, type AgedGame, type AgeKind } from "@/lib/dataAge";
import { useDataClock } from "./DataPulseProvider";

/** "Checked 4 min ago", or a filled warning once that is too long. Nothing for games that have started. */
export function DataAge({ kind, games, subject, className }: { kind: AgeKind; games: readonly AgedGame[]; subject?: string; className?: string }) {
  const { checks, now } = useDataClock();
  const line = dataAge({ kind, games, checks, now, subject });
  if (!line) return null;
  return (
    <p className={cn("text-caption tabular-nums", className)} data-age={kind}>
      {/* Both looks are the same height, so the warning moves nothing. */}
      <span className={cn("inline-block rounded py-0.5", line.warn ? "bg-warn-fg/10 px-1.5 text-warn-fg" : "text-fg-muted")}>{line.text}</span>
    </p>
  );
}
