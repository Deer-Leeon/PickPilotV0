"use client";

import Link from "next/link";
import type { Game, InjuryReportEntry, StatWindow, TeamWindowProfile } from "@/data/types";
import { formatAverage, shortName } from "@/lib/format";
import { routes } from "@/lib/routes";
import { readBoost } from "./boostMatch";
import { schemeEdges } from "./matchupSignals";
import { FeaturedOverPill, studioDisplay } from "./StudioParts";
import type { StudioDuelist } from "./studioDuel";
import { cn } from "@/lib/cn";

/** The stored bench and the stored scheme and injury notes, under the five starter lanes. */
export function StudioDuelFooter({
  league,
  game,
  date,
  sample,
  away,
  home,
  awayProfile,
  homeProfile,
  injuries,
  players,
}: {
  league: string;
  game: Game;
  date?: string;
  sample: StatWindow;
  away: readonly StudioDuelist[];
  home: readonly StudioDuelist[];
  awayProfile: TeamWindowProfile | null;
  homeProfile: TeamWindowProfile | null;
  injuries: readonly InjuryReportEntry[];
  players: readonly { id: string; name: string }[];
}) {
  const sides = [
    { team: game.away, players: byDepth(away), opponent: game.home.team.abbr, home: false },
    { team: game.home, players: byDepth(home), opponent: game.away.team.abbr, home: true },
  ].filter((side) => side.players.length > 0);
  const edges = awayProfile && homeProfile ? schemeEdges(awayProfile, homeProfile, game.away.team.abbr, game.home.team.abbr) : [];
  const impacts = injuries.flatMap((entry) => {
    const line = impactLine(entry, players, league, date);
    return line ? [line] : [];
  });
  if (sides.length === 0 && edges.length === 0 && impacts.length === 0) return null;

  return (
    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
      {sides.length > 0 ? (
        <section className="rounded-xl border border-white/[0.08] bg-[#131720] p-4">
          <h3 className={cn(studioDisplay, "text-[16px] leading-none font-bold text-white uppercase")}>Key bench rotation</h3>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sides.map((side) => (
              <div key={side.team.team.abbr}>
                <p className="text-[11px] tracking-[0.14em] text-warm-muted uppercase">{side.team.team.abbr} Bench</p>
                <ul className="mt-2 space-y-2">
                  {side.players.map((entry) => {
                    const player = entry.player.player;
                    const averages = entry.player.averages[sample];
                    return (
                      <li key={player.id} className="flex items-center gap-2">
                        <span className="min-w-0 flex-1">
                          <span className={cn(studioDisplay, "block truncate text-[15px] leading-none font-bold text-white")}>{player.name}</span>
                          <span className="mt-1 block text-[11px] text-warm-muted tabular-nums">
                            {formatAverage(averages.pts)}P · {formatAverage(averages.reb)}R · {formatAverage(averages.ast)}A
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
        </section>
      ) : null}
      {edges.length > 0 || impacts.length > 0 ? (
        <section className="rounded-xl border border-white/[0.08] bg-[#131720] p-4">
          <h3 className={cn(studioDisplay, "text-[16px] leading-none font-bold text-white uppercase")}>Scheme mismatches & injury impact</h3>
          {edges.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {edges.map((edge) => (
                <li key={edge.text} className="text-[12px] text-zinc-200">{edge.text}</li>
              ))}
            </ul>
          ) : null}
          {impacts.length > 0 ? (
            <ul className={cn("flex flex-wrap gap-2", edges.length > 0 && "mt-3")}>
              {impacts.map((impact) => (
                <li key={impact.label}>
                  {impact.href ? (
                    <Link href={impact.href} className="rounded bg-rose-500/10 px-2 py-1 text-[11px] text-rose-300">{impact.label}</Link>
                  ) : (
                    <span className="rounded bg-rose-500/10 px-2 py-1 text-[11px] text-rose-300">{impact.label}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function byDepth(players: readonly StudioDuelist[]): StudioDuelist[] {
  return [...players].sort((a, b) => a.player.player.depthOrder - b.player.player.depthOrder);
}

function impactLine(
  entry: InjuryReportEntry,
  players: readonly { id: string; name: string }[],
  league: string,
  date?: string,
): { label: string; href: string | null } | null {
  if (!entry.impactNote) return null;
  const reading = readBoost(entry.impactNote, players.map((player) => player.name));
  const out = `${shortName(entry.playerName)} ${entry.status}`;
  if (!reading.name || !reading.arrow) return { label: out, href: null };
  const figure = reading.arrow.split(" → ")[0];
  const match = players.find((player) => player.name === reading.name);
  return {
    label: `${out} → ${figure} ${shortName(reading.name)}`,
    href: match ? routes.studioPlayers(league, match.id, date) : null,
  };
}
