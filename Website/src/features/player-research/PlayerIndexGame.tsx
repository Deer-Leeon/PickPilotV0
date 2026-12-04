import Link from "next/link";
import { BookBadge } from "@/components/media/BookBadge";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { GradeBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { GameRoster, RotationPlayer, SlateGamePlayers } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import { formatPropLine } from "@/lib/research/stats";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { routes } from "@/lib/routes";

/** A player's name on its own line, which wraps rather than cut off; his position and featured line under it, and the grade on the right. */
function PlayerRow({ league, entry }: { league: string; entry: RotationPlayer }) {
  const { player, featuredProp } = entry;
  return (
    <li>
      <Link
        href={routes.player(league, player.id, featuredProp ? { stat: featuredProp.stat } : undefined)}
        {...flashKey(standOutTargets.player(player.id))}
        className="flex items-center justify-between gap-2 rounded-xl bg-raised px-2.5 py-2 transition hover:bg-active"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-7 shrink-0" />
          <span className="min-w-0">
            <span className="block text-label font-semibold text-fg">{player.name}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 font-mono text-caption text-fg-muted">
              <span className="text-fg-subtle">{player.position}</span>
              {featuredProp ? (
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  Over {formatPropLine(featuredProp.line, featuredProp.stat)} · {formatOdds(featuredProp.over.price)}
                  <BookBadge book={featuredProp.over.book} />
                </span>
              ) : (
                <span>No props posted</span>
              )}
            </span>
          </span>
        </span>
        {featuredProp ? <GradeBadge grade={featuredProp.grade} className="shrink-0" /> : null}
      </Link>
    </li>
  );
}

function Group({ league, label, players }: { league: string; label: string; players: readonly RotationPlayer[] }) {
  if (players.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <h4 className="px-1 text-caption font-medium text-fg-subtle">{label}</h4>
      <ul className="space-y-1.5">
        {players.map((entry) => (
          <PlayerRow key={entry.player.id} league={league} entry={entry} />
        ))}
      </ul>
    </div>
  );
}

function TeamColumn({ league, roster }: { league: string; roster: GameRoster }) {
  const listed = roster.starters.length + roster.bench.length > 0;
  return (
    <section className="min-w-0 space-y-3">
      <h3 {...flashKey(standOutTargets.team(roster.team.id))} className="flex items-center gap-2 text-label font-bold tracking-tight text-fg">
        <TeamLogo team={roster.team} className="size-5 rounded-md p-0.5" />
        {roster.team.fullName}
      </h3>
      {listed ? (
        <>
          <Group league={league} label="Starters" players={roster.starters} />
          <Group league={league} label="Bench" players={roster.bench} />
        </>
      ) : (
        <p className="px-3 py-4 text-label text-fg-muted">No players listed for the {roster.team.nickname} yet.</p>
      )}
    </section>
  );
}

/** One game on the players index: both teams' rotations, starters then bench, and the way to the full rotation. */
export function PlayerIndexGame({ league, game, rosters }: { league: string } & SlateGamePlayers) {
  return (
    <Card className="@container p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-body font-bold tracking-tight text-fg">
          {game.away.team.nickname} <span className="font-normal text-fg-subtle">@</span> {game.home.team.nickname}
          <span className="ml-2.5 font-mono text-caption font-normal text-fg-muted">{formatTipTime(game.startsAt)}</span>
        </h2>
        <Link
          href={routes.game(league, game.id, "lineups", { rotation: "full" })}
          className="shrink-0 whitespace-nowrap text-label text-fg-muted transition hover:text-fg"
        >
          Full rotation →
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2">
        <TeamColumn league={league} roster={rosters.away} />
        <TeamColumn league={league} roster={rosters.home} />
      </div>
    </Card>
  );
}
