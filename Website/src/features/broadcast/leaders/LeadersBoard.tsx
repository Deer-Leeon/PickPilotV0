"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Term } from "@/components/ui/Term";
import type { LeaderRow } from "@/data/types";
import { leaderLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { explain } from "@/lib/glossary";
import { LEADER_FILTERS, LEADER_FILTER_LABELS, LEADER_WINDOWS } from "@/lib/research/leaders";
import { sampleOptions } from "@/lib/research/sample";
import { broadcastLeaders } from "@/lib/research/broadcast/leaders";
import { isTypingTarget } from "../shell/isTypingTarget";
import { useLeaderResearchHref } from "./BroadcastLeaderBits";
import { BroadcastLeadersPodium } from "./BroadcastLeadersPodium";
import { BroadcastLeadersTable } from "./BroadcastLeadersTable";
import { useBroadcastLeadersParams } from "./leadersParams";

const WINDOW_OPTIONS = sampleOptions(LEADER_WINDOWS);

/** Leaders' Table view: the filters, the podium and the ranked table, with arrow keys, Enter to save and O to open. */
export function LeadersBoard({
  league,
  date,
  gameId,
  games,
  rows,
}: {
  league: string;
  date: string;
  gameId: string | null;
  games: readonly { id: string; label: string }[];
  rows: readonly LeaderRow[];
}) {
  const router = useRouter();
  const researchHref = useLeaderResearchHref(league);
  const { toggle } = useSlip();
  const [activeId, setActiveId] = useState<string | null>(null);
  const { params, setParams, category, sample, unique, needle } = useBroadcastLeadersParams();
  const leaders = broadcastLeaders(rows, { date, gameId, needle, sample, category, unique });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target) || (event.target instanceof HTMLElement && event.target.tagName === "BUTTON")) return;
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
        if (row.price !== 0) toggle(leaderLeg(league, row));
      } else if (event.key === "o") {
        router.push(researchHref(row));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId, leaders, league, researchHref, router, toggle]);

  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-lg bg-card px-3 py-1.5">
        {LEADER_FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            aria-pressed={category === filter}
            onClick={() => void setParams({ cat: filter === "ALL" ? null : filter })}
            className={cn("min-h-8 shrink-0 rounded-full px-2 py-1.5 text-caption sm:min-h-0 sm:py-0.5", category === filter ? "bg-accent-soft text-accent-fg" : "text-fg-muted hover:text-fg")}
          >
            {LEADER_FILTER_LABELS[filter]}
          </button>
        ))}
        <input
          value={params.q ?? ""}
          onChange={(event) => void setParams({ q: event.target.value.trim() ? event.target.value : null })}
          placeholder="Search"
          aria-label="Search leaders"
          className="ml-auto w-28 shrink-0 rounded-lg bg-inset px-2 py-1 text-label text-fg outline-none placeholder:text-fg-muted"
        />
        <button
          type="button"
          aria-pressed={unique}
          onClick={() => void setParams({ unique: unique ? null : "1" })}
          className={cn("min-h-8 shrink-0 rounded-full px-2 py-1.5 text-caption sm:min-h-0 sm:py-0.5", unique ? "bg-accent-soft text-accent-fg" : "text-fg-muted hover:text-fg")}
        >
          Best per player
        </button>
        <span className="flex shrink-0 items-center gap-2">
          <span className="text-caption text-fg-muted">
            <Term {...explain("SAMPLE")}>Sample</Term>
          </span>
          <SegmentedControl label="Sample window" options={WINDOW_OPTIONS} value={sample} onChange={(item) => void setParams({ window: item === "season" ? null : item })} />
        </span>
      </div>
      <div className="flex flex-col gap-3 @3xl:min-h-0 @3xl:flex-1">
        {leaders.length === 0 ? (
          <div className="flex flex-1 items-center rounded-lg bg-card">
            <EmptyState title="Nothing to rank here yet" description="No props on this slate have enough games behind them." />
          </div>
        ) : (
          <>
            <BroadcastLeadersPodium league={league} leaders={leaders} window={sample} />
            <BroadcastLeadersTable
              league={league}
              leaders={leaders}
              games={games}
              window={sample}
              activeId={leaders.some((item) => item.row.id === activeId) ? activeId : null}
            />
          </>
        )}
        <div className="flex shrink-0 items-start justify-between gap-4">
          <p className="text-label leading-relaxed text-fg-muted">
            Players need eight games and twenty minutes a night to qualify. Past results do not predict future outcomes.
          </p>
          <p className="hidden shrink-0 text-caption text-fg-subtle @3xl:block">↑↓ navigate · Enter slip · O open</p>
        </div>
      </div>
    </>
  );
}
