"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { Game, MatchupPosition, StatAverages, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatAverage } from "@/lib/format";
import { routes } from "@/lib/routes";
import { readBoost } from "@/lib/research/studio/boostMatch";
import { divergingEdge, edgeValue, scoringEdge, type EdgeStat } from "@/lib/research/studio/scoringEdge";
import { teamAccent } from "../shared/teamAccent";
import { FeaturedOverPill } from "../shared/FeaturedOverPill";
import { card, fieldLabel } from "../shared/styles";
import type { StudioDuelist } from "./studioDuel";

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
}: {
  league: string;
  game: Game;
  date?: string;
  stat: EdgeStat;
  sample: StatWindow;
  awayStarters: readonly StudioDuelist[];
  homeStarters: readonly StudioDuelist[];
}) {
  const starters = buildDuels(awayStarters, homeStarters);
  if (starters.length === 0) {
    return <p className={cn(card, "px-5 py-4 text-body text-fg-muted")}>The duels appear once both teams list their starters.</p>;
  }

  return (
    <div className="@container space-y-3">
      {starters.map((duel) => (
        <DuelLane key={duel.key} league={league} game={game} date={date} duel={duel} stat={stat} sample={sample} />
      ))}
    </div>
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
  const lead = bar?.side === "home" ? teamAccent(game.home.team) : teamAccent(game.away.team);

  return (
    <article className={cn(card, "grid grid-cols-1 items-center gap-4 px-4 py-4 @2xl:grid-cols-[minmax(0,1fr)_10rem_minmax(0,1fr)]")}>
      <DuelSide league={league} game={game} date={date} entry={duel.away} position={duel.position} align="start" sample={sample} stat={stat} />
      <div className="text-center">
        <p className={fieldLabel}>{duel.position} · {stat}</p>
        <div className="relative mx-auto mt-1.5 h-1.5 max-w-36 rounded-full bg-inset">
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
        <p className="mt-1.5 min-h-5 text-body font-semibold whitespace-nowrap text-fg tabular-nums">
          {edge ? `${ahead.team.abbr} +${formatAverage(edge.margin)}` : awayValue > 0 && awayValue === homeValue ? "Even" : null}
        </p>
        {tag ? <p className="text-caption font-medium text-good-fg">{tag}</p> : null}
      </div>
      <DuelSide league={league} game={game} date={date} entry={duel.home} position={duel.position} align="end" sample={sample} stat={stat} />
    </article>
  );
}

/** One starter: who he is, what he averages, and his featured over. */
function DuelSide({
  league,
  game,
  date,
  entry,
  position,
  align,
  sample,
  stat,
}: {
  league: string;
  game: Game;
  date?: string;
  entry: StudioDuelist;
  position: string;
  align: "start" | "end";
  sample: StatWindow;
  stat: EdgeStat;
}) {
  const { player, averages, featuredProp, featuredHits } = entry.player;
  const href = routes.studioPlayers(league, player.id, date, undefined, { stat });
  const end = align === "end";
  const home = player.teamId === game.home.team.id;
  return (
    <div {...flashKey(standOutTargets.player(player.id))} className={cn("flex min-w-0 flex-col gap-2.5", end ? "@2xl:items-end @2xl:text-right" : "items-start")}>
      <Link href={href} className={cn("group flex min-w-0 items-center gap-3", end && "@2xl:flex-row-reverse")}>
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-11!" />
        <span className="min-w-0">
          <span className="block text-name font-semibold text-fg group-hover:text-accent-fg">{player.name}</span>
          <span className="mt-0.5 block text-label text-fg-muted tabular-nums">
            <span className="sr-only">{position}, </span>
            {averageLine(averages[sample])}
          </span>
        </span>
      </Link>
      <FeaturedOverPill
        league={league}
        playerId={player.id}
        playerName={player.name}
        prop={featuredProp}
        opponent={home ? game.away.team.abbr : game.home.team.abbr}
        home={home}
        hits={featuredHits}
        align={end ? "end" : "start"}
      />
    </div>
  );
}

function averageLine(averages: StatAverages): string {
  return `${formatAverage(averages.pts)} pts · ${formatAverage(averages.reb)} reb · ${formatAverage(averages.ast)} ast`;
}
