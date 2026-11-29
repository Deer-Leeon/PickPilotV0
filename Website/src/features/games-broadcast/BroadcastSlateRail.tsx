"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { Game, MarketSide } from "@/data/types";
import { boardLeg, type BoardMarket, type BoardSide } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatRecord, formatTipTime } from "@/lib/format";
import { formatOdds, formatSpread } from "@/lib/research/odds";
import { routes } from "@/lib/routes";
import { SLATE_FILTERS, SLATE_FILTER_LABELS, matchesSlateFilter, nationalTvCount, type SlateFilter } from "./slateFilter";

/** The night's lines beside the map. A missing price or line is left blank. */
export function BroadcastSlateRail({
  league,
  games,
  selectedId,
  filter,
  onFilter,
  onSelectGame,
}: {
  league: string;
  games: readonly Game[];
  selectedId: string;
  filter: SlateFilter;
  onFilter: (filter: SlateFilter) => void;
  onSelectGame: (gameId: string) => void;
}) {
  const shown = games.filter((game) => matchesSlateFilter(game, filter));
  return (
    <aside className="flex max-h-[46%] w-full shrink-0 flex-col overflow-hidden border-b border-[#1F2633] bg-[#0E1117] lg:h-full lg:max-h-none lg:w-[360px] lg:border-r lg:border-b-0">
      <div className="shrink-0 border-b border-[#1F2633] px-3 py-2.5">
        <p className="font-mono text-[11px] text-white">
          {games.length} {games.length === 1 ? "Game" : "Games"} · {nationalTvCount(games)} National TV
        </p>
        <div className="mt-2 flex gap-1">
          {SLATE_FILTERS.map((entry) => (
            <button
              key={entry}
              type="button"
              aria-pressed={filter === entry}
              onClick={() => onFilter(entry)}
              className={cn(
                "rounded-full border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap",
                filter === entry ? "border-amber-400/60 bg-amber-500/15 text-amber-100" : "border-transparent text-warm-muted hover:text-warm",
              )}
            >
              {SLATE_FILTER_LABELS[entry]}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
        {shown.map((game) => (
          <SlateCard key={game.id} league={league} game={game} selected={game.id === selectedId} onSelect={() => onSelectGame(game.id)} />
        ))}
      </div>
    </aside>
  );
}

function SlateCard({ league, game, selected, onSelect }: { league: string; game: Game; selected: boolean; onSelect: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const best = [game.markets.spread.away, game.markets.spread.home, game.markets.moneyline.away, game.markets.moneyline.home, game.markets.total.over, game.markets.total.under].some((side) => side.isBest);
  useEffect(() => {
    const node = ref.current;
    const scroller = node?.parentElement;
    if (!selected || !node || !scroller) return;
    const top = node.offsetTop;
    const bottom = top + node.offsetHeight;
    if (top < scroller.scrollTop) scroller.scrollTop = top;
    else if (bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = bottom - scroller.clientHeight;
  }, [selected]);
  return (
    <article
      ref={ref}
      onClick={onSelect}
      className={cn("cursor-pointer rounded-lg border p-2.5", selected ? "border-amber-400/70 bg-amber-500/[0.06]" : "border-transparent bg-[#0B0D10]")}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-[10px] text-warm-muted">
          <span className="truncate">{formatTipTime(game.startsAt)} · {game.network}</span>
          {best ? <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" aria-label="Best line" /> : null}
        </span>
        <Link href={routes.broadcastMatchup(league, game.id)} onClick={(event) => event.stopPropagation()} className="shrink-0 font-mono text-[10px] text-amber-300 hover:text-amber-200">
          Matchup →
        </Link>
      </div>
      <div className="mt-2 space-y-1.5">
        <TeamLine league={league} game={game} side="away" />
        <TeamLine league={league} game={game} side="home" />
      </div>
    </article>
  );
}

function TeamLine({ league, game, side }: { league: string; game: Game; side: "away" | "home" }) {
  const { team, record } = game[side];
  const totalSide = side === "away" ? "over" : "under";
  return (
    <span className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5">
      <span className="flex min-w-0 items-center gap-1.5">
        <TeamLogo team={team} className="size-6! rounded-md! p-0.5!" />
        <span className="min-w-0">
          <span className="block truncate text-[12px] font-medium text-white">{team.nickname}</span>
          <span className="block font-mono text-[10px] text-warm-muted">{team.abbr} · {formatRecord(record)}</span>
        </span>
      </span>
      <span className="grid grid-cols-3 gap-1">
        <OddsCell league={league} game={game} market="spread" side={side} data={game.markets.spread[side]} />
        <OddsCell league={league} game={game} market="moneyline" side={side} data={game.markets.moneyline[side]} />
        <OddsCell league={league} game={game} market="total" side={totalSide} data={game.markets.total[totalSide]} />
      </span>
    </span>
  );
}

function OddsCell({
  league,
  game,
  market,
  side,
  data,
}: {
  league: string;
  game: Game;
  market: BoardMarket;
  side: BoardSide;
  data: MarketSide;
}) {
  const { legs, toggle } = useSlip();
  const missing = market === "moneyline" ? data.price === 0 : data.line === null || data.price === 0;
  const leg = missing ? null : boardLeg(league, game, market, side);
  if (!leg || leg.price === 0) return <span className="block h-8 w-14" />;
  const saved = legs.some((item) => item.id === leg.id);
  const primary = market === "spread"
    ? formatSpread(data.line ?? 0)
    : market === "moneyline"
      ? formatOdds(data.price)
      : `${side === "over" ? "O" : "U"} ${data.line}`;
  const secondary = market === "moneyline" ? null : formatOdds(data.price);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${primary}${secondary ? ` ${secondary}` : ""}${saved ? ", in slip" : ""}`}
      onClick={(event) => {
        event.stopPropagation();
        toggle(leg);
      }}
      className={cn(
        "relative flex h-9 w-[4.4rem] flex-col items-center justify-center rounded px-0.5 text-center font-mono text-[10px] leading-tight tabular-nums",
        saved ? "bg-amber-500/25 text-amber-100" : "bg-white/[0.04] text-warm",
      )}
    >
      {data.isBest ? <span className="absolute top-0.5 right-0.5 size-1 rounded-full bg-emerald-400" /> : null}
      <span className="whitespace-nowrap">{primary}{saved && !secondary ? " ✓" : ""}</span>
      {secondary ? <span className={cn("whitespace-nowrap", saved ? undefined : "text-warm-muted")}>{secondary}{saved ? " ✓" : ""}</span> : null}
    </button>
  );
}
