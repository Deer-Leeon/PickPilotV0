"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { Game, InjuryReportEntry, MatchupPosition, StatAverages, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatAverage } from "@/lib/format";
import { routes } from "@/lib/routes";
import { readBoost } from "./boostMatch";
import { divergingEdge, edgeValue, scoringEdge, type EdgeStat } from "./scoringEdge";
import { studioAccent } from "./studioAccent";
import { FeaturedOverPill, studioDisplay } from "./StudioParts";
import { StudioDuelFooter } from "./StudioDuelFooter";
import type { StudioDuelist, StudioTeamSlice } from "./studioDuel";

const POSITIONS: MatchupPosition[] = ["PG", "SG", "SF", "PF", "C"];

export interface StudioDuel {
  key: string;
  position: string;
  away: StudioDuelist;
  home: StudioDuelist;
}

/** Starters by position. A side with no counterpart is left out. */
export function buildDuels(awayStarters: readonly StudioDuelist[], homeStarters: readonly StudioDuelist[]): StudioDuel[] {
  return POSITIONS.flatMap((position) => {
    const away = awayStarters.find((entry) => entry.player.player.matchupPosition === position);
    const home = homeStarters.find((entry) => entry.player.player.matchupPosition === position);
    return away && home ? [{ key: position, position, away, home }] : [];
  });
}

/** Five lanes, away on the left and home on the right. */
export function PositionalDuelMatrix({
  league,
  game,
  date,
  stat,
  sample,
  awayStarters,
  homeStarters,
  awayBench,
  homeBench,
  awayTeam,
  homeTeam,
  awayInjuries,
  homeInjuries,
}: {
  league: string;
  game: Game;
  date?: string;
  stat: EdgeStat;
  sample: StatWindow;
  awayStarters: readonly StudioDuelist[];
  homeStarters: readonly StudioDuelist[];
  awayBench: readonly StudioDuelist[];
  homeBench: readonly StudioDuelist[];
  awayTeam: StudioTeamSlice | null;
  homeTeam: StudioTeamSlice | null;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
}) {
  const starters = buildDuels(awayStarters, homeStarters);
  const players = [...awayStarters, ...homeStarters, ...awayBench, ...homeBench].map((entry) => ({
    id: entry.player.player.id,
    name: entry.player.player.name,
  }));

  return (
    <section>
      <div className="space-y-2">
        {starters.map((duel) => (
          <DuelLane key={duel.key} league={league} game={game} date={date} duel={duel} stat={stat} sample={sample} />
        ))}
      </div>
      <StudioDuelFooter
        league={league}
        game={game}
        date={date}
        sample={sample}
        away={awayBench}
        home={homeBench}
        awayProfile={awayTeam?.profile[sample] ?? null}
        homeProfile={homeTeam?.profile[sample] ?? null}
        injuries={[...awayInjuries, ...homeInjuries]}
        players={players}
      />
    </section>
  );
}

function DuelLane({ league, game, date, duel, stat, sample }: { league: string; game: Game; date?: string; duel: StudioDuel; stat: EdgeStat; sample: StatWindow }) {
  const awayValue = edgeValue(duel.away.player.averages[sample], stat);
  const homeValue = edgeValue(duel.home.player.averages[sample], stat);
  const edge = scoringEdge(awayValue, homeValue);
  const bar = divergingEdge(awayValue, homeValue);
  const ahead = edge?.side === "home" ? game.home : game.away;
  const boost = duel.away.boost ?? duel.home.boost;
  const tag = boost ? readBoost(boost, [duel.away.player.player.name, duel.home.player.player.name]).tag : "";
  const lead = bar?.side === "home" ? studioAccent(game.home.team) : studioAccent(game.away.team);

  return (
    <article className="grid grid-cols-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#131720] px-3 py-3.5 lg:grid-cols-[215px_max-content_minmax(0,1fr)_max-content_215px] lg:gap-3">
      <PlayerIdentity league={league} date={date} entry={duel.away} position={duel.position} align="start" sample={sample} />
      <div>
        <FeaturedOverPill league={league} playerId={duel.away.player.player.id} playerName={duel.away.player.player.name} prop={duel.away.player.featuredProp} opponent={game.home.team.abbr} home={false} hits={duel.away.player.featuredHits} />
      </div>
      <div className="text-center">
        <div className="relative mx-auto h-1 max-w-40">
          <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/15" />
          {bar ? (
            <span
              className="absolute top-0 h-full rounded-full"
              style={{
                width: `${bar.fill * 50}%`,
                background: lead,
                ...(bar.side === "away" ? { right: "50%" } : { left: "50%" }),
              }}
            />
          ) : null}
        </div>
        <p className={cn(studioDisplay, "mt-1 h-4 text-[15px] leading-4 font-bold whitespace-nowrap text-zinc-100")}>
          {edge ? `${ahead.team.abbr} +${formatAverage(edge.margin)}` : null}
        </p>
        <p className="h-4 truncate text-[10px] leading-4 whitespace-nowrap text-emerald-300">{tag}</p>
      </div>
      <div className="lg:justify-self-end">
        <FeaturedOverPill league={league} playerId={duel.home.player.player.id} playerName={duel.home.player.player.name} prop={duel.home.player.featuredProp} opponent={game.away.team.abbr} home hits={duel.home.player.featuredHits} />
      </div>
      <PlayerIdentity league={league} date={date} entry={duel.home} position={duel.position} align="end" sample={sample} />
    </article>
  );
}

function PlayerIdentity({
  league,
  date,
  entry,
  position,
  align,
  sample,
}: {
  league: string;
  date?: string;
  entry: StudioDuelist;
  position: string;
  align: "start" | "end";
  sample: StatWindow;
}) {
  const { player, averages } = entry.player;
  const href = routes.studioPlayers(league, player.id, date);
  const end = align === "end";
  return (
    <div className={cn("flex min-w-0 items-center gap-2 lg:w-[215px] lg:shrink-0", end && "lg:flex-row-reverse lg:text-right")}>
      {end ? null : <span className="w-6 shrink-0 text-[10px] tracking-[0.14em] text-warm-muted">{position}</span>}
      <Link href={href} className={cn("flex min-w-0 items-center gap-2", end && "lg:flex-row-reverse")}>
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-10!" />
        <span className="min-w-0">
          <span className={cn(studioDisplay, "block truncate text-[16px] leading-none font-bold text-white")}>{player.name}</span>
          <span className="mt-1 block text-[11px] text-warm-muted tabular-nums">{averageLine(averages[sample])}</span>
        </span>
      </Link>
    </div>
  );
}

function averageLine(averages: StatAverages): string {
  return `${formatAverage(averages.pts)}P · ${formatAverage(averages.reb)}R · ${formatAverage(averages.ast)}A`;
}
