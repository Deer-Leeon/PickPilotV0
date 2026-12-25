import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { periodLabel, type LiveMargin, type LiveScore, type MockupLiveGame, type PeriodKind } from "@/lib/research/studio/mockupLive";
import type { PossessionSide } from "@/lib/research/studio/livePossession";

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
  live = false,
  possession = null,
}: {
  game: MockupLiveGame;
  score: LiveScore;
  margin: LiveMargin;
  final: boolean;
  clock: string | null;
  period: number | null;
  kind?: PeriodKind;
  /** True while the game is on. Possession is drawn only then. */
  live?: boolean;
  possession?: PossessionSide | null;
}) {
  const ball = live ? possession : null;
  const holder = ball === "away" ? game.away.abbr : ball === "home" ? game.home.abbr : null;
  return (
    <div className="flex items-end justify-between gap-3">
      <Club team={game.away} score={score.away} ahead={margin.leader === "away"} ball={ball === "away"} />
      <div className="pb-1 text-center">
        <p className="text-label font-medium text-fg">{final ? "Final" : clock ? `${period === null ? "" : periodLabel(period, kind)} ${clock}` : "Live"}</p>
        <p className="mt-0.5 text-caption text-fg-muted">{margin.label}</p>
        {holder ? <p className="mt-1 text-caption font-semibold text-fg">{holder} ball</p> : null}
      </div>
      <Club team={game.home} score={score.home} ahead={margin.leader === "home"} ball={ball === "home"} home />
    </div>
  );
}

function Club({
  team,
  score,
  ahead,
  ball,
  home = false,
}: {
  team: MockupLiveGame["away"];
  score: number | null;
  ahead: boolean;
  ball: boolean;
  home?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5", home && "flex-row-reverse", ahead && "bg-selected text-selected-fg", ball && !ahead && "bg-tint")}>
      <TeamLogo team={team} className="size-9" />
      <div className={cn("min-w-0", home && "text-right")}>
        <p data-fit className={cn("font-display text-headline font-bold tabular-nums", ahead ? "text-selected-fg" : "text-fg")}>
          {shown(score)}
        </p>
        <p className={cn("flex items-center gap-1 text-caption", home && "justify-end", ahead ? "text-selected-fg" : "text-fg-muted")}>
          {ball ? <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", ahead ? "bg-selected-fg" : "bg-good")} /> : null}
          <span>{team.abbr}</span>
        </p>
      </div>
    </div>
  );
}
