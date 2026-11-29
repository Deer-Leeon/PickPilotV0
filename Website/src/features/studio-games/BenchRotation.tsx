import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { Game, Position, StatWindow } from "@/data/types";
import { formatAverage } from "@/lib/format";
import { routes } from "@/lib/routes";
import { FeaturedOverPill, studioDisplay } from "./StudioParts";
import type { StudioDuelist } from "./studioDuel";
import { cn } from "@/lib/cn";

/** Both benches, listed by depth, under the five starter lanes. */
export function BenchRotation({
  league,
  game,
  date,
  sample,
  away,
  home,
}: {
  league: string;
  game: Game;
  date?: string;
  sample: StatWindow;
  away: readonly StudioDuelist[];
  home: readonly StudioDuelist[];
}) {
  const sides = [
    { team: game.away, players: byDepth(away), opponent: game.home.team.abbr, home: false },
    { team: game.home, players: byDepth(home), opponent: game.away.team.abbr, home: true },
  ].filter((side) => side.players.length > 0);
  if (sides.length === 0) return null;
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
      {sides.map((side) => (
        <section key={side.team.team.abbr} className="rounded-xl border border-white/[0.08] bg-[#101520]/90 p-4">
          <h3 className={cn(studioDisplay, "text-[16px] leading-none font-bold text-white uppercase")}>{side.team.team.abbr} Bench</h3>
          <ul className="mt-3 space-y-2">
            {side.players.map((entry) => {
              const player = entry.player.player;
              const href = routes.studioPlayers(league, player.id, date);
              const averages = entry.player.averages[sample];
              return (
                <li key={player.id} className="flex items-center gap-2">
                  <Link href={href} className="flex min-w-0 flex-1 items-center gap-2">
                    <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-7!" />
                    <span className="w-4 shrink-0 text-[10px] tracking-[0.12em] text-warm-muted">{positionPill(player.position)}</span>
                    <span className="min-w-0">
                      <span className={cn(studioDisplay, "block truncate text-[15px] leading-none font-bold text-white")}>{player.name}</span>
                      <span className="mt-1 block text-[11px] text-warm-muted tabular-nums">
                        {formatAverage(averages.pts)}P · {formatAverage(averages.reb)}R · {formatAverage(averages.ast)}A
                      </span>
                    </span>
                  </Link>
                  <FeaturedOverPill league={league} playerId={player.id} playerName={player.name} prop={entry.player.featuredProp} opponent={side.opponent} home={side.home} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function byDepth(players: readonly StudioDuelist[]): StudioDuelist[] {
  return [...players].sort((a, b) => a.player.player.depthOrder - b.player.player.depthOrder);
}

function positionPill(position: Position): string {
  if (position === "C") return "C";
  if (position === "SF" || position === "PF" || position === "F") return "F";
  return "G";
}
