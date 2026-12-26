import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { periodLabel, type LiveMargin, type LiveScore, type MockupLiveGame, type PeriodKind } from "@/lib/research/studio/mockupLive";

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

/** The score as of the playhead, the clock, and the margin. */
export function GameScore({
  game,
  score,
  margin,
  final,
  clock,
  period,
  kind = "quarters",
  meta = true,
}: {
  game: MockupLiveGame;
  score: LiveScore;
  margin: LiveMargin;
  final: boolean;
  clock: string | null;
  period: number | null;
  kind?: PeriodKind;
  /** False when the night strip already holds the clock. */
  meta?: boolean;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <Club team={game.away} score={score.away} />
      <div className="pb-1 text-center">
        {meta ? <p className="text-label font-medium tabular-nums text-fg">{final ? "Final" : clock ? `${period === null ? "" : periodLabel(period, kind)} ${clock}` : "Live"}</p> : null}
        <p className={meta ? "mt-0.5 text-caption text-fg-muted" : "text-caption text-fg-muted"}>{margin.label}</p>
      </div>
      <Club team={game.home} score={score.home} home />
    </div>
  );
}

function Club({
  team,
  score,
  home = false,
}: {
  team: MockupLiveGame["away"];
  score: number | null;
  home?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2", home && "flex-row-reverse")}>
      <TeamLogo team={team} className="size-9!" />
      <div className={cn("min-w-0", home && "text-right")}>
        <p data-fit className="font-display text-headline font-bold tabular-nums text-fg">
          {shown(score)}
        </p>
        <p className={cn("text-caption text-fg-muted", home && "text-right")}>{team.abbr}</p>
      </div>
    </div>
  );
}
