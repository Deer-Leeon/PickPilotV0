import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { periodLabel, type LiveMargin, type LiveScore, type MockupLiveGame, type PeriodKind } from "@/lib/research/studio/mockupLive";

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

/** The score as of the playhead, the clock, and the margin. The periods are in the scoring summary under it. */
export function GameScore({
  game,
  score,
  margin,
  final,
  clock,
  period,
  kind = "quarters",
}: {
  game: MockupLiveGame;
  score: LiveScore;
  margin: LiveMargin;
  final: boolean;
  clock: string | null;
  period: number | null;
  kind?: PeriodKind;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <Club team={game.away} score={score.away} ahead={margin.leader === "away"} />
      <div className="pb-1 text-center">
        <p className="text-label font-medium text-fg">{final ? "Final" : clock ? `${period === null ? "" : periodLabel(period, kind)} ${clock}` : "Live"}</p>
        <p className="mt-0.5 text-caption text-fg-muted">{margin.label}</p>
      </div>
      <Club team={game.home} score={score.home} ahead={margin.leader === "home"} home />
    </div>
  );
}

function Club({
  team,
  score,
  ahead,
  home = false,
}: {
  team: MockupLiveGame["away"];
  score: number | null;
  ahead: boolean;
  home?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5", home && "flex-row-reverse", ahead && "bg-selected text-selected-fg")}>
      <TeamLogo team={team} className="size-9" />
      <div className={cn("min-w-0", home && "text-right")}>
        <p data-fit className={cn("font-display text-headline font-bold tabular-nums", ahead ? "text-selected-fg" : "text-fg")}>
          {shown(score)}
        </p>
        <p className={cn("text-caption", ahead ? "text-selected-fg" : "text-fg-muted")}>{team.abbr}</p>
      </div>
    </div>
  );
}
