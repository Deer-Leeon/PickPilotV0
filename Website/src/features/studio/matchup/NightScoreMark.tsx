"use client";

import { cn } from "@/lib/cn";
import { contrastRatio } from "@/lib/color";
import { formatTipTime } from "@/lib/format";
import { periodLabel } from "@/lib/research/studio/mockupLive";
import type { LiveHeader } from "@/lib/research/studio/liveHeader";
import type { MockupNightGame } from "@/lib/research/studio/mockupNight";
import { teamAccent } from "../shared/teamAccent";

function shown(score: number | null): string {
  return score === null ? "" : String(score);
}

/** Live, Final, or the tip: one short line, no pill. */
function NightStatus({ game, hasScore }: { game: MockupNightGame; hasScore: boolean }) {
  if (game.status === "live") {
    return (
      <span className="inline-flex items-center gap-1 text-caption font-semibold leading-none tracking-wide text-good-fg uppercase">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-good animate-live-dot motion-reduce:animate-none" />
        Live
      </span>
    );
  }
  if (game.status === "final") {
    return <span className="text-caption font-semibold leading-none tracking-wide text-fg-muted uppercase">Final</span>;
  }
  if (game.status === "postponed") {
    return <span className="font-display text-title font-bold text-fg">Postponed</span>;
  }
  if (!hasScore) {
    return <span className="font-display text-title font-bold tabular-nums text-fg">{formatTipTime(game.startsAt)}</span>;
  }
  return null;
}

function statusWord(game: MockupNightGame, live: LiveHeader | null): string {
  if (game.status === "live" && live?.clock) {
    const clock = live.period === null ? live.clock : `${periodLabel(live.period, live.kind)} ${live.clock}`;
    const ball = live.possession === "away" ? `${game.away.team.abbr} ball` : live.possession === "home" ? `${game.home.team.abbr} ball` : null;
    return ball ? `${clock}, ${ball}` : clock;
  }
  if (game.status === "live") return "Live";
  if (game.status === "final") return "Final";
  if (game.status === "postponed") return "Postponed";
  return formatTipTime(game.startsAt);
}

function LiveCenter({ live }: { live: LiveHeader }) {
  const clock = live.clock ? (live.period === null ? live.clock : `${periodLabel(live.period, live.kind)} ${live.clock}`) : "Live";
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-label font-semibold leading-none tabular-nums text-fg">
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-good animate-live-dot motion-reduce:animate-none" />
      {clock}
    </span>
  );
}

const LIGHT_DIGITS = "#f8fafc";
const DARK_DIGITS = "#09090b";

function ScoreMark({ value, ball, color }: { value: number | null; ball: boolean; color: string }) {
  const digits = contrastRatio(color, LIGHT_DIGITS) >= contrastRatio(color, DARK_DIGITS) ? LIGHT_DIGITS : DARK_DIGITS;
  return (
    <span
      data-fit
      className={cn(
        "inline-flex items-center justify-center rounded-lg px-1.5 pt-0 pb-1 font-display text-score font-bold leading-none tabular-nums",
        ball ? null : "text-fg",
      )}
      style={ball ? { backgroundColor: color, color: digits } : undefined}
    >
      {shown(value)}
    </span>
  );
}

/** The opened game: the two scores with the clock between them. The club with the ball has its score filled in that club's colour, with the same space around the number on every side. */
export function NightScoreMark({ game, live = null }: { game: MockupNightGame; live?: LiveHeader | null }) {
  const hasScore = game.away.score !== null && game.home.score !== null;
  const word = statusWord(game, live);
  const clubs = `${game.away.team.abbr} ${game.neutral === true ? "vs" : "at"} ${game.home.team.abbr}`;
  const showLive = game.status === "live" && live !== null;
  const awayColor = teamAccent(game.away.team);
  const homeColor = teamAccent(game.home.team);
  const awayBall = showLive && live.possession === "away";
  const homeBall = showLive && live.possession === "home";
  return (
    <div
      data-night-score=""
      aria-label={hasScore ? `${clubs}, ${shown(game.away.score)} to ${shown(game.home.score)}, ${word}` : `${clubs}, ${word}`}
      className="flex h-full items-center justify-center self-stretch px-1 sm:px-2"
    >
      {hasScore ? (
        <div className="flex items-center gap-2 sm:gap-3">
          <ScoreMark value={game.away.score} ball={awayBall} color={awayColor} />
          {showLive ? <LiveCenter live={live} /> : <NightStatus game={game} hasScore={hasScore} />}
          <ScoreMark value={game.home.score} ball={homeBall} color={homeColor} />
        </div>
      ) : (
        <NightStatus game={game} hasScore={hasScore} />
      )}
    </div>
  );
}
