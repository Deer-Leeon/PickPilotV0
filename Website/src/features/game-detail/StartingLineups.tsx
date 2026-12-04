import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { Badge, GradeBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { GameRosters, MatchupPosition, RotationPlayer, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatAverage, lastName } from "@/lib/format";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { researchHref } from "./researchHref";

const POSITIONS: MatchupPosition[] = ["PG", "SG", "SF", "PF", "C"];

interface StartingLineupsProps {
  league: string;
  rosters: GameRosters;
  window: StatWindow;
  /** Player to outline in emerald: the one the research shortcut points to. */
  spotlightPlayerId: string | null;
}

interface StarterCardProps {
  league: string;
  entry: RotationPlayer;
  window: StatWindow;
  align: "left" | "right";
  spotlight: boolean;
}

/** One average. In a narrow card the label sits above the number, so a row never wraps for one player only. */
function StarterStat({ label, value }: { label: string; value: number }) {
  return (
    <span className="flex flex-col whitespace-nowrap @sm:flex-row @sm:gap-1">
      <span>{label}</span>
      <strong className="font-semibold text-fg">{formatAverage(value)}</strong>
    </span>
  );
}

function StarterCard({ league, entry, window, align, spotlight }: StarterCardProps) {
  const { player, featuredProp } = entry;
  const averages = entry.averages[window];
  const mirrored = align === "right";

  return (
    <Link
      href={researchHref(league, entry)}
      {...flashKey(standOutTargets.player(player.id))}
      className={cn(
        // Only the spotlight player is outlined. The border keeps its width so every tile is the same size.
        "flex min-w-0 flex-col justify-between gap-2 rounded-xl border bg-raised px-2 py-2 transition hover:bg-active @sm:px-3.5",
        spotlight ? "border-good/50" : "border-transparent",
      )}
    >
      {/* In a narrow card the name gets a line of its own under the headshot and grade, so it is never cut off. */}
      <div className={cn("flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 @sm:flex-nowrap @sm:gap-2.5", mirrored && "flex-row-reverse")}>
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-7" />
        <span
          className={cn(
            "order-last basis-full wrap-break-word text-label font-semibold text-fg @sm:order-none @sm:min-w-0 @sm:flex-1 @sm:basis-auto",
            mirrored && "text-right",
          )}
        >
          {/* The full name from the card width where two of the longest fit side by side. */}
          <span className="@[34rem]:hidden">{lastName(player.name)}</span>
          <span className="hidden @[34rem]:inline">{player.name}</span>
        </span>
        {featuredProp ? <GradeBadge grade={featuredProp.grade} className="text-caption" /> : null}
      </div>
      <div className="flex items-center justify-between gap-1 font-mono text-caption text-fg-muted @sm:text-caption">
        <StarterStat label="PTS" value={averages.pts} />
        <StarterStat label="REB" value={averages.reb} />
        <StarterStat label="AST" value={averages.ast} />
      </div>
    </Link>
  );
}

/**
 * Both starting fives, position against position, with each starter's averages and prop grade.
 * The header's shortcut opens the starter outlined in emerald.
 *
 * The card is a size container and its contents follow the card's width, not the
 * screen's, so the tiles only spell out full names where two of them fit side by side.
 */
export function StartingLineups({ league, rosters, window, spotlightPlayerId }: StartingLineupsProps) {
  const { away, home } = rosters;
  const out = [...home.injuries, ...away.injuries].filter((entry) => entry.status === "OUT");
  const spotlight = [...away.starters, ...home.starters].find((entry) => entry.player.id === spotlightPlayerId);

  return (
    <Card className="@container flex min-h-0 flex-col px-4 py-4 shadow-lg sm:px-5">
      <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex items-center gap-2.5">
          <h2 className="whitespace-nowrap text-name font-bold tracking-tight text-fg">Starting lineups</h2>
          <Badge
            tone={rosters.lineupStatus === "confirmed" ? "good" : "neutral"}
            className="rounded-md px-2 py-1 text-caption"
          >
            {rosters.lineupStatus === "confirmed" ? "✓ Confirmed" : "Projected"}
          </Badge>
        </div>
        {spotlight ? (
          <Link
            href={researchHref(league, spotlight)}
            className="flex shrink-0 select-none items-center gap-1.5 rounded-xl bg-raised px-3.5 py-2 text-label font-medium text-fg-soft transition hover:bg-active hover:text-fg"
          >
            <span>{spotlight.player.name} prop research</span>
            <span aria-hidden="true" className="text-good-fg">
              →
            </span>
          </Link>
        ) : null}
      </div>

      <div className="mb-2 grid shrink-0 grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)] items-center gap-1.5 px-1 @sm:grid-cols-[minmax(0,1fr)_2.25rem_minmax(0,1fr)] @sm:gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <TeamLogo team={away.team} className="size-5 rounded-md p-0.5" />
          <span className="min-w-0 wrap-break-word text-label font-bold tracking-tight text-fg"><span className="@sm:hidden">{away.team.nickname}</span><span className="hidden @sm:inline">{away.team.fullName}</span></span>
        </div>
        <div className="text-center text-caption text-fg-subtle">Pos</div>
        <div className="flex min-w-0 items-center justify-end gap-2">
          <span className="min-w-0 wrap-break-word text-right text-label font-bold tracking-tight text-fg"><span className="@sm:hidden">{home.team.nickname}</span><span className="hidden @sm:inline">{home.team.fullName}</span></span>
          <TeamLogo team={home.team} className="size-5 rounded-md p-0.5" />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2">
        {POSITIONS.map((position, index) => {
          const awayStarter = away.starters[index];
          const homeStarter = home.starters[index];
          if (!awayStarter || !homeStarter) return null;
          return (
            <div key={position} className="grid flex-1 grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)] items-stretch gap-1.5 @sm:grid-cols-[minmax(0,1fr)_2.25rem_minmax(0,1fr)] @sm:gap-2">
              <StarterCard
                league={league}
                entry={awayStarter}
                window={window}
                align="left"
                spotlight={awayStarter.player.id === spotlightPlayerId}
              />
              <div className="flex items-center justify-center">
                <span className="font-mono text-caption font-bold text-fg-muted @sm:text-caption">{position}</span>
              </div>
              <StarterCard
                league={league}
                entry={homeStarter}
                window={window}
                align="right"
                spotlight={homeStarter.player.id === spotlightPlayerId}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-2 font-mono text-label">
        <span className="text-fg-muted">Key injuries tonight:</span>
        {out.length === 0 ? (
          <span className="text-caption text-fg-subtle">None reported</span>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {out.map((entry) => (
              <span key={entry.id} className="rounded bg-bad/10 px-2 py-0.5 text-caption text-bad-fg" {...flashKey(standOutTargets.injury(entry.id))}>
                {lastName(entry.playerName)} ({entry.teamId.toUpperCase()} · OUT)
              </span>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
