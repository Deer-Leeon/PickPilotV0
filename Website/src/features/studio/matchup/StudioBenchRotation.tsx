"use client";

import type { Game, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatAverage } from "@/lib/format";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { FeaturedOverPill } from "../shared/FeaturedOverPill";
import { card, fieldLabel, sectionTitle } from "../shared/styles";
import type { StudioDuelist } from "./studioDuel";

/** Both benches in depth order, under the five starter lanes when the full rotation is shown. */
export function StudioBenchRotation({
  league,
  game,
  sample,
  away,
  home,
}: {
  league: string;
  game: Game;
  sample: StatWindow;
  away: readonly StudioDuelist[];
  home: readonly StudioDuelist[];
}) {
  const sides = [
    { team: game.away, players: byDepth(away), opponent: game.home.team.abbr, home: false },
    { team: game.home, players: byDepth(home), opponent: game.away.team.abbr, home: true },
  ].filter((side) => side.players.length > 0);

  return (
    <section className={cn(card, "@container mt-4 p-5")}>
      <h3 className={sectionTitle}>Bench rotation</h3>
      {sides.length === 0 ? (
        <p className="mt-3 text-body text-fg-muted">No bench players listed for either team.</p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-5 @xl:grid-cols-2">
          {sides.map((side) => (
            <div key={side.team.team.abbr}>
              <p className={fieldLabel}>{side.team.team.nickname} bench</p>
              <ul className="mt-2 space-y-3">
                {side.players.map((entry) => {
                  const player = entry.player.player;
                  const averages = entry.player.averages[sample];
                  return (
                    <li key={player.id} {...flashKey(standOutTargets.player(player.id))} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="min-w-48 flex-1">
                        <span className="block text-body font-semibold text-fg">{player.name}</span>
                        <span className="mt-0.5 block text-label whitespace-nowrap text-fg-muted tabular-nums">
                          {formatAverage(averages.pts)} pts · {formatAverage(averages.reb)} reb · {formatAverage(averages.ast)} ast
                        </span>
                      </span>
                      <FeaturedOverPill league={league} playerId={player.id} playerName={player.name} prop={entry.player.featuredProp} opponent={side.opponent} home={side.home} />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function byDepth(players: readonly StudioDuelist[]): StudioDuelist[] {
  return [...players].sort((a, b) => a.player.player.depthOrder - b.player.player.depthOrder);
}
