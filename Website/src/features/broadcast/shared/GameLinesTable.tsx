"use client";

import { Fragment } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { BestLineLegend } from "@/components/research/BestTag";
import { RuledOutChips } from "@/components/research/RuledOutChips";
import { SlateOddsCell } from "@/components/research/SlateOddsCell";
import type { Game, GameTeam, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { BROADCAST_ODDS } from "./broadcastOdds";

/**
 * The one column template of a game's lines. The price columns have a fixed
 * width, so Spread, Moneyline and Total line up down the page and under the
 * labels. Below the container width each team stacks over its three prices.
 */
const LINES_TABLE = "hidden items-center gap-x-3 @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_repeat(3,9.5rem)]";
const LINES_STACK = "flex flex-col @3xl:hidden";
const LINES_PRICES = "grid grid-cols-3 gap-1.5";

const MARKET_LABELS = ["Spread", "Moneyline", "Total"] as const;

/** The Best key and the three column labels, lined up over `GameLinesTable`. Needs an `@container` ancestor. */
export function GameLinesLabels() {
  const labels = MARKET_LABELS.map((label) => (
    <span key={label} className="text-center text-caption font-semibold text-fg-muted">
      {label}
    </span>
  ));
  return (
    <>
      <div className={cn(LINES_STACK, "gap-2")}>
        <BestLineLegend />
        <div className={LINES_PRICES}>{labels}</div>
      </div>
      <div className={LINES_TABLE}>
        <BestLineLegend />
        {labels}
      </div>
    </>
  );
}

interface GameLinesTableProps {
  league: string;
  game: Game;
  /** The players each side has ruled out, named beside its record. */
  awayInjuries?: readonly InjuryReportEntry[];
  homeInjuries?: readonly InjuryReportEntry[];
}

/** Each team with its record and its spread, moneyline and total prices, as the Games board lays them out. */
export function GameLinesTable({ league, game, awayInjuries = [], homeInjuries = [] }: GameLinesTableProps) {
  const teams = [
    { team: game.away, injuries: awayInjuries, side: "away", total: "over" },
    { team: game.home, injuries: homeInjuries, side: "home", total: "under" },
  ] as const;
  return (
    <>
      <div className={cn(LINES_STACK, "gap-4")}>
        {teams.map(({ team, injuries, side, total }) => (
          <div key={side}>
            <TeamLine team={team} injuries={injuries} />
            <div className={cn(LINES_PRICES, "mt-3")}>
              <SlateOddsCell league={league} game={game} market="spread" side={side} layout="stack" look={BROADCAST_ODDS} />
              <SlateOddsCell league={league} game={game} market="moneyline" side={side} layout="stack" look={BROADCAST_ODDS} />
              <SlateOddsCell league={league} game={game} market="total" side={total} layout="stack" look={BROADCAST_ODDS} />
            </div>
          </div>
        ))}
      </div>
      <div className={cn(LINES_TABLE, "gap-y-3")}>
        {teams.map(({ team, injuries, side, total }) => (
          <Fragment key={side}>
            <TeamLine team={team} injuries={injuries} />
            <SlateOddsCell league={league} game={game} market="spread" side={side} layout="row" look={BROADCAST_ODDS} />
            <SlateOddsCell league={league} game={game} market="moneyline" side={side} layout="row" look={BROADCAST_ODDS} />
            <SlateOddsCell league={league} game={game} market="total" side={total} layout="row" look={BROADCAST_ODDS} />
          </Fragment>
        ))}
      </div>
    </>
  );
}

function TeamLine({ team, injuries }: { team: GameTeam; injuries: readonly InjuryReportEntry[] }) {
  return (
    <div {...flashKey(standOutTargets.team(team.team.id))} className="flex min-w-0 items-center gap-3">
      <TeamLogo team={team.team} className="size-9!" />
      {/* The full name wraps rather than being cut off. */}
      <div className="min-w-0">
        <p className="text-body font-semibold text-fg">{team.team.fullName}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-label text-fg-muted tabular-nums">{formatRecord(team.record)}</span>
          <RuledOutChips injuries={injuries} />
        </p>
      </div>
    </div>
  );
}
