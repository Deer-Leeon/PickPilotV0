"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { EmptyState } from "@/components/ui/EmptyState";
import type { LeaderRow, League, SlateDate } from "@/data/types";
import { leaderLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { LEADER_FILTERS, LEADER_FILTER_LABELS, bestPerPlayer, leaderWindowRecord, rankLeaders, selectLeaders, type LeaderFilter, type LeaderWindow } from "@/lib/research/leaders";
import { leaderResearchHref } from "./BroadcastLeaderBits";
import { BroadcastShell } from "./BroadcastShell";
import { BroadcastLeadersPodium } from "./BroadcastLeadersPodium";
import { BroadcastLeadersTable } from "./BroadcastLeadersTable";

const WINDOWS = ["l5", "l10", "season"] as const;

/** Hit-rate leaders for one slate date. The classic leaders page is a different screen. */
export function BroadcastLeadersScreen({
  league,
  dates,
  date,
  today,
  games,
  rows,
}: {
  league: League;
  dates: readonly SlateDate[];
  date: string;
  today: string;
  games: readonly { id: string; label: string }[];
  rows: readonly LeaderRow[];
}) {
  const router = useRouter();
  const { toggle } = useSlip();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [params, setParams] = useQueryStates({
    date: parseAsString,
    cat: parseAsStringLiteral(LEADER_FILTERS),
    game: parseAsString,
    window: parseAsStringLiteral(["l5", "l10"] as const),
    q: parseAsString,
    unique: parseAsString,
  });
  const category: LeaderFilter = params.cat ?? "ALL";
  const sample: LeaderWindow = params.window ?? "season";
  const unique = params.unique === "1";
  const gameId = params.game && games.some((game) => game.id === params.game) ? params.game : null;
  const needle = params.q?.trim().toLowerCase() ?? "";
  const pool = rows.filter((row) => {
    if (row.date !== date) return false;
    if (gameId && row.gameId !== gameId) return false;
    if (needle && !`${row.name} ${row.propLabel} ${row.team.abbr}`.toLowerCase().includes(needle)) return false;
    return leaderWindowRecord(row, sample) !== null;
  });
  const ranked = rankLeaders(pool, sample);
  const byCategory = category === "ALL" ? ranked : ranked.filter((row) => row.category === category);
  const leaders = selectLeaders(unique ? bestPerPlayer(byCategory) : ranked, unique ? "ALL" : category);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (!target || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || target.isContentEditable) return;
      if (leaders.length === 0) return;
      const index = leaders.findIndex((item) => item.row.id === activeId);
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = event.key === "ArrowDown"
          ? Math.min(leaders.length - 1, index < 0 ? 0 : index + 1)
          : Math.max(0, index < 0 ? 0 : index - 1);
        setActiveId(leaders[next]?.row.id ?? null);
        return;
      }
      const row = index >= 0 ? leaders[index]?.row : null;
      if (!row) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (row.price !== 0) toggle(leaderLeg(league.id, row));
      } else if (event.key === "o") {
        router.push(leaderResearchHref(league.id, row));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId, leaders, league.id, router, toggle]);
  const selectDate = (next: string) => {
    void setParams({ date: next === today ? null : next, game: null });
  };

  return (
    <BroadcastShell league={league} active="leaders" gameId={gameId ?? games[0]?.id ?? null} breadcrumb="leaders" dates={dates} selectedDate={date} onSelectDate={selectDate}>
      <div className="flex h-full min-h-0 flex-col bg-[#0B0D10] p-3">
        <div className="flex h-9 shrink-0 items-center gap-2 overflow-x-auto rounded-lg border border-[#1F2633] bg-[#0E1117] px-3">
          {LEADER_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={category === filter}
              onClick={() => void setParams({ cat: filter === "ALL" ? null : filter })}
              className={cn("shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px]", category === filter ? "bg-amber-500/20 text-amber-100" : "text-warm-muted hover:text-warm")}
            >
              {LEADER_FILTER_LABELS[filter]}
            </button>
          ))}
          <input
            value={params.q ?? ""}
            onChange={(event) => void setParams({ q: event.target.value.trim() ? event.target.value : null })}
            placeholder="Search"
            aria-label="Search leaders"
            className="ml-auto w-28 shrink-0 rounded-lg border border-[#1F2633] bg-[#0B0D10] px-2 py-1 text-xs text-white outline-none placeholder:text-warm-muted"
          />
          <select
            aria-label="Game"
            value={gameId ?? "all"}
            onChange={(event) => void setParams({ game: event.target.value === "all" ? null : event.target.value })}
            className="shrink-0 rounded-lg border border-[#1F2633] bg-[#0B0D10] px-2 py-1 font-mono text-[10px] text-warm"
          >
            <option value="all">All Games</option>
            {games.map((game) => (
              <option key={game.id} value={game.id}>{game.label}</option>
            ))}
          </select>
          <button
            type="button"
            aria-pressed={unique}
            onClick={() => void setParams({ unique: unique ? null : "1" })}
            className={cn("shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px]", unique ? "bg-amber-500/20 text-amber-100" : "text-warm-muted hover:text-warm")}
          >
            Best Per Player
          </button>
          <span className="flex shrink-0 items-center gap-1">
            {WINDOWS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={sample === item}
                onClick={() => void setParams({ window: item === "season" ? null : item })}
                className={cn("rounded-full px-2 py-0.5 font-mono text-[10px] uppercase", sample === item ? "bg-amber-500/20 text-amber-100" : "text-warm-muted hover:text-warm")}
              >
                {item === "season" ? "Season" : item.toUpperCase()}
              </button>
            ))}
          </span>
        </div>
        <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3">
          {leaders.length === 0 ? (
            <div className="flex min-h-0 flex-1 items-center rounded-lg border border-[#1F2633] bg-[#0E1117]">
              <EmptyState title="Nothing to rank here yet" description="No props on this slate have enough games behind them." />
            </div>
          ) : (
            <>
              <BroadcastLeadersPodium league={league.id} leaders={leaders} window={sample} />
              <BroadcastLeadersTable
                league={league.id}
                leaders={leaders}
                games={games}
                window={sample}
                activeId={leaders.some((item) => item.row.id === activeId) ? activeId : null}
              />
            </>
          )}
          <div className="flex shrink-0 items-start justify-between gap-4">
            <p className="text-[11px] leading-relaxed text-warm-muted">
              Ranked by {sample === "season" ? "season" : sample === "l5" ? "the last 5" : "the last 10"} hit rate on tonight&apos;s line, then by sample size. Players need eight games and twenty minutes a night to qualify. Past results do not predict future outcomes.
            </p>
            <p className="shrink-0 font-mono text-[10px] text-warm-muted/70">↑↓ navigate · Enter slip · O open</p>
          </div>
        </div>
      </div>
    </BroadcastShell>
  );
}
