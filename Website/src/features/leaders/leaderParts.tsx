import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { LeaderRow } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { FAVORABLE_HIT_RATE } from "@/lib/research/hitRate";
import type { LeaderWindow } from "@/lib/research/leaders";

/** A player's headshot or a team's logo. */
export function Identity({ row, size }: { row: LeaderRow; size: string }) {
  return row.kind === "player" ? (
    <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className={size} />
  ) : (
    <TeamLogo team={row.team} className={cn(size, "rounded-lg p-1")} />
  );
}

/** The latest results the sample shows, as Studio's ticks do: the last 5 on L5, the last 10 otherwise. */
export function recentResults(row: LeaderRow, window: LeaderWindow): readonly boolean[] {
  return window === "l5" ? row.lastFive : row.lastTen;
}

/** One square per game, newest last: green for a hit, red for a miss. */
export function LastResults({ results }: { results: readonly boolean[] }) {
  const hits = results.filter(Boolean).length;
  return (
    <span role="img" aria-label={`${hits} of the last ${results.length} hit`} className="flex items-center gap-1">
      {results.map((hit, index) => (
        <span key={index} className={cn("size-2.5 rounded-xs", hit ? "bg-good-fg" : "bg-bad")} />
      ))}
    </span>
  );
}

/** The sample's record as a rate and a bar. A sample with no games has no rate, never 0%. */
export function HitRateBar({ record }: { record: { hits: number; sample: number } | null }) {
  if (!record) return <span className="font-mono text-label text-fg-faint">—</span>;
  const rate = record.hits / record.sample;
  const favorable = rate >= FAVORABLE_HIT_RATE;
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center justify-between gap-2 font-mono text-label">
        <span className={cn("font-bold", favorable ? "text-good-fg" : "text-bad-fg")}>{formatPercent(rate)}</span>
        <span className="text-caption text-fg-muted">
          {record.hits}/{record.sample}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-raised">
        <div className={cn("h-full rounded-full", favorable ? "bg-good" : "bg-bad")} style={{ width: `${rate * 100}%` }} />
      </div>
    </div>
  );
}
