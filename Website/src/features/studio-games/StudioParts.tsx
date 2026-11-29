"use client";

import { GradeBadge } from "@/components/ui/Badge";
import type { Game, InjuryReportEntry, PlayerProp } from "@/data/types";
import { boardLeg, propLeg, type BoardMarket, type BoardSide } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatPercent, formatRecord, shortName } from "@/lib/format";
import { formatOdds, formatSpread } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { TeamLogo } from "@/components/media/TeamLogo";
import { easternClock, tipWindow } from "./tipWindow";

export const studioDisplay = "font-[family-name:var(--font-studio-display)] tracking-tight";

/** Resting and saved treatment for a prop or period-line button. */
export const studioChoice = "rounded-lg border border-white/[0.1] bg-[#121824] transition-colors hover:bg-[#182030]";
export const studioChoiceOn = "rounded-lg border border-amber-400/80 bg-amber-500/15 text-amber-200";

/** Tip time, window, and network. Shared by the slate cards and the matchup hero. */
export function StudioTipPillar({ startsAt, network }: { startsAt: string; network: string }) {
  const window = tipWindow(startsAt);
  return (
    <div className="flex w-[112px] shrink-0 flex-col items-center justify-center border-r border-white/[0.08] bg-black/20 px-3 py-4 text-center">
      <p className={cn(studioDisplay, "text-[22px] leading-none font-extrabold text-zinc-100")}>{easternClock(startsAt)}</p>
      <p className="mt-1 text-[10px] tracking-[0.18em] text-warm-muted uppercase">ET</p>
      {window ? <p className="mt-0.5 text-[9px] tracking-[0.12em] text-warm-muted">{window}</p> : null}
      <span className={cn("mt-2 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide", networkTone(network))}>{network}</span>
    </div>
  );
}

export function StudioTeamWing({
  team,
  injuries,
  align,
  medallion = false,
}: {
  team: Game["away"];
  injuries: readonly InjuryReportEntry[];
  align: "start" | "end";
  /** Frosted tile behind the logo. The matchup hero asks for it; the slate does not. */
  medallion?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", align === "end" && "lg:flex-row-reverse lg:text-right")}>
      <span className={medallion ? "rounded-2xl border border-white/15 bg-white/[0.04] p-2" : undefined}>
        <TeamLogo team={team.team} className="size-14! rounded-xl!" />
      </span>
      <div className="min-w-0">
        <p className={cn(studioDisplay, "truncate text-[22px] leading-none font-bold text-white")}>
          {team.team.fullName}{" "}
          <span className="text-[15px] font-semibold text-warm-muted tabular-nums">({formatRecord(team.record)})</span>
        </p>
        {injuries.length > 0 ? (
          <div className={cn("mt-1.5 flex flex-wrap gap-1", align === "end" && "lg:justify-end")}>
            {injuries.map((entry) => (
              <span key={entry.id} className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] text-red-200">
                {shortName(entry.playerName)} {entry.status}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Spread, moneyline, and total. Each posted side is its own slip leg. */
export function StudioMarketRow({ league, game }: { league: string; game: Game }) {
  return (
    <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
      <MarketPill league={league} game={game} market="spread" />
      <MarketPill league={league} game={game} market="moneyline" />
      <MarketPill league={league} game={game} market="total" />
    </div>
  );
}

function networkTone(network: string): string {
  if (network === "TNT") return "bg-amber-400/20 text-amber-200";
  if (network === "ESPN") return "bg-red-700/30 text-red-200";
  return "bg-white/10 text-warm-muted";
}

function MarketPill({ league, game, market }: { league: string; game: Game; market: BoardMarket }) {
  const label = market === "spread" ? "Spread" : market === "moneyline" ? "Moneyline" : "Total";
  const sides: BoardSide[] = market === "total" ? ["over", "under"] : ["away", "home"];
  return (
    <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
      <p className="text-center text-[9px] tracking-[0.16em] text-warm-muted uppercase">{label}</p>
      <div className="mt-1 grid grid-cols-2 gap-1">
        {sides.map((side) => (
          <SideButton key={side} league={league} game={game} market={market} side={side} />
        ))}
      </div>
    </div>
  );
}

function SideButton({ league, game, market, side }: { league: string; game: Game; market: BoardMarket; side: BoardSide }) {
  const { legs, toggle } = useSlip();
  const posted = postedSide(game, market, side);
  const leg = posted ? boardLeg(league, game, market, side) : null;
  if (!leg || leg.price === 0) return <span className="block h-7" />;
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(leg)}
      className={cn(
        "rounded-md border px-2.5 py-1.5 text-[10px] tabular-nums transition-colors",
        saved ? "border-amber-400/70 bg-amber-500/15 text-amber-200" : "border-white/[0.08] bg-white/[0.03] text-warm hover:bg-white/[0.08]",
      )}
    >
      {sideLabel(game, market, side)}
    </button>
  );
}

function postedSide(game: Game, market: BoardMarket, side: BoardSide): boolean {
  if (market === "total" && (side === "over" || side === "under")) {
    const cell = game.markets.total[side];
    return cell.line !== null && cell.price !== 0;
  }
  if ((side !== "away" && side !== "home") || market === "total") return false;
  const cell = market === "spread" ? game.markets.spread[side] : game.markets.moneyline[side];
  return market === "moneyline" ? cell.price !== 0 : cell.line !== null && cell.price !== 0;
}

function sideLabel(game: Game, market: BoardMarket, side: BoardSide): string {
  if (market === "total" && (side === "over" || side === "under")) {
    const cell = game.markets.total[side];
    return `${side === "over" ? "O" : "U"} ${cell.line} ${formatOdds(cell.price)}`;
  }
  if (side !== "away" && side !== "home") return "";
  const team = game[side].team.abbr;
  if (market === "spread") {
    const cell = game.markets.spread[side];
    return `${team} ${formatSpread(cell.line ?? 0)} ${formatOdds(cell.price)}`;
  }
  return `${team} ${formatOdds(game.markets.moneyline[side].price)}`;
}

/** The featured over, saved into the slip. A missing price is left off. */
export function FeaturedOverPill({
  league,
  playerId,
  playerName,
  prop,
  opponent,
  home,
  hits,
}: {
  league: string;
  playerId: string;
  playerName: string;
  prop: PlayerProp | null;
  opponent: string;
  home: boolean;
  /** Season hits on this over. Left out when the sample is empty. */
  hits?: { hits: number; total: number } | null;
}) {
  const { legs, toggle } = useSlip();
  if (!prop || prop.over.price === 0) return null;
  const leg = propLeg({
    league,
    playerId,
    playerName,
    stat: prop.stat,
    line: prop.line,
    side: "over",
    price: prop.over.price,
    book: prop.over.book,
    matchup: home ? `vs ${opponent}` : `@ ${opponent}`,
  });
  const saved = legs.some((item) => item.id === leg.id);
  const rate = hits && hits.total > 0 ? formatPercent(hits.hits / hits.total) : null;
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(leg)}
      className={cn("inline-flex shrink-0 items-center gap-1 px-2 py-1 text-[10px] tabular-nums", saved ? studioChoiceOn : cn(studioChoice, "text-warm"))}
    >
      <span className={saved ? "font-semibold" : "font-semibold text-zinc-100"}>
        O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
        {rate ? ` · ${rate}` : ""}
      </span>
      <span className={saved ? "text-xs" : "text-xs text-zinc-400"}>{formatOdds(prop.over.price)}</span>
      <GradeBadge grade={prop.grade} />
    </button>
  );
}
