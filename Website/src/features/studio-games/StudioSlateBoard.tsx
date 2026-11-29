"use client";

import type { ReactNode } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { BoardMarket, BoardSide } from "@/features/slip/legs";
import { boardLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import type { Game, GameTeam, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord, shortName } from "@/lib/format";
import { formatOdds, formatSpread } from "@/lib/research/odds";
import { studioDisplay } from "./StudioParts";
import { easternClock, tipWindow } from "./tipWindow";

const PILL = "w-full rounded-lg border px-3 py-1.5 text-center text-[12px] tabular-nums transition-colors";
const PILL_REST = "border-white/[0.08] bg-[#181D28] text-warm hover:bg-[#1F2634]";
const PILL_ON = "border-amber-400/80 bg-amber-500/15 text-amber-200";

/** Clock, zone, window, and network. The games card and the matchup header share it. */
export function StudioTipMark({ startsAt, network }: { startsAt: string; network: string }) {
  const window = tipWindow(startsAt);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <p className={cn(studioDisplay, "text-[15px] leading-none font-semibold text-zinc-300")}>{easternClock(startsAt)}</p>
      <p className="text-[10px] tracking-[0.18em] text-warm-muted uppercase">ET</p>
      {window ? <p className="text-[9px] tracking-[0.12em] text-warm-muted">{window}</p> : null}
      {network ? <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide", networkTone(network))}>{network}</span> : null}
    </div>
  );
}

/** Away and home rows with the posted spread, moneyline, and total. */
export function StudioSlateGrid({
  league,
  game,
  awayInjuries,
  homeInjuries,
  leading,
}: {
  league: string;
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
  /** Sits above the team names, on the same line as the market labels. */
  leading?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,2.1fr)_repeat(3,minmax(0,1fr))] items-center gap-x-3 gap-y-2.5 px-4 py-3">
      {leading ?? <span />}
      <ColumnLabel>Spread</ColumnLabel>
      <ColumnLabel>Moneyline</ColumnLabel>
      <ColumnLabel>Total</ColumnLabel>
      <TeamLine team={game.away} injuries={awayInjuries} />
      <SlatePill league={league} game={game} market="spread" side="away" />
      <SlatePill league={league} game={game} market="moneyline" side="away" />
      <SlatePill league={league} game={game} market="total" side="over" />
      <TeamLine team={game.home} injuries={homeInjuries} />
      <SlatePill league={league} game={game} market="spread" side="home" />
      <SlatePill league={league} game={game} market="moneyline" side="home" />
      <SlatePill league={league} game={game} market="total" side="under" />
    </div>
  );
}

function networkTone(network: string): string {
  if (network === "TNT") return "bg-amber-400/20 text-amber-200";
  if (network === "ESPN") return "bg-red-700/30 text-red-200";
  return "bg-white/10 text-warm-muted";
}

function ColumnLabel({ children }: { children: string }) {
  return <span className="text-center text-[10px] tracking-wider text-zinc-500 uppercase">{children}</span>;
}

function TeamLine({ team, injuries }: { team: GameTeam; injuries: readonly InjuryReportEntry[] }) {
  const outs = injuries.filter((entry) => entry.status === "OUT");
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden="true" className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: team.team.color }} />
      <TeamLogo team={team.team} className="size-9!" />
      <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={cn(studioDisplay, "text-[22px] leading-none font-bold text-white")}>{team.team.fullName}</span>
        <span className="text-[13px] text-warm-muted tabular-nums">({formatRecord(team.record)})</span>
        {outs.map((entry) => (
          <span key={entry.id} className="rounded border border-rose-500/20 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-300/90">
            {shortName(entry.playerName)} OUT
          </span>
        ))}
      </p>
    </div>
  );
}

function SlatePill({ league, game, market, side }: { league: string; game: Game; market: BoardMarket; side: BoardSide }) {
  const { legs, toggle } = useSlip();
  const parts = cellParts(game, market, side);
  const leg = parts ? boardLeg(league, game, market, side) : null;
  if (!parts || !leg || leg.price === 0) return <span className="block h-8" />;
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <button type="button" aria-pressed={saved} onClick={() => toggle(leg)} className={cn(PILL, saved ? PILL_ON : PILL_REST)}>
      <span className={saved ? "font-semibold" : "font-semibold text-zinc-100"}>{parts.line}</span>
      {parts.price ? <span className={saved ? "ml-1.5 text-xs" : "ml-1.5 text-xs text-zinc-400"}>{parts.price}</span> : null}
    </button>
  );
}

function cellParts(game: Game, market: BoardMarket, side: BoardSide): { line: string; price: string | null } | null {
  if (market === "total" && (side === "over" || side === "under")) {
    const cell = game.markets.total[side];
    if (cell.line === null || cell.price === 0) return null;
    return { line: `${side === "over" ? "O" : "U"} ${cell.line}`, price: formatOdds(cell.price) };
  }
  if ((side !== "away" && side !== "home") || market === "total") return null;
  if (market === "spread") {
    const cell = game.markets.spread[side];
    if (cell.line === null || cell.price === 0) return null;
    return { line: formatSpread(cell.line), price: formatOdds(cell.price) };
  }
  const cell = game.markets.moneyline[side];
  if (cell.price === 0) return null;
  return { line: formatOdds(cell.price), price: null };
}
