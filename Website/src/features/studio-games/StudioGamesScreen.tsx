"use client";

import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { League, SlateDate } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatWeekdayDate } from "@/lib/format";
import { StudioDockedSlip } from "./StudioDockedSlip";
import { StudioFaceOffCard, type StudioCardData } from "./StudioFaceOffCard";
import { StudioShell } from "./StudioShell";
import { useStudioDate } from "./studioParams";
import { STUDIO_FILTERS, STUDIO_FILTER_LABELS, matchesStudioFilter, type StudioFilter } from "./studioSlate";

/** The games workspace: face-off cards and the docked slip for the date in the URL. */
export function StudioGamesScreen({
  league,
  dates,
  cards,
}: {
  league: League;
  dates: readonly SlateDate[];
  cards: readonly StudioCardData[];
}) {
  const { selectedDate, selectDate } = useStudioDate(dates);
  const [filter, setFilter] = useState<StudioFilter>("all");
  const slate = cards
    .filter((card) => card.game.date === selectedDate)
    .filter((card) => matchesStudioFilter(card.game, filter))
    .sort((a, b) => a.game.startsAt.localeCompare(b.game.startsAt));
  const date = dates.find((entry) => entry.date === selectedDate);
  const dated = date && !date.isToday ? date.date : undefined;
  const night = cards.filter((card) => card.game.date === selectedDate).sort((a, b) => a.game.startsAt.localeCompare(b.game.startsAt));

  return (
    <StudioShell league={league} active="games" dates={dates} selectedDate={selectedDate} onSelectDate={selectDate}>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="font-[family-name:var(--font-studio-display)] text-[22px] leading-none font-bold tracking-tight text-white uppercase">
              {date?.isToday ? "Tonight's slate" : date ? formatWeekdayDate(date.date) : "Slate"} · {slate.length}{" "}
              {slate.length === 1 ? "game" : "games"}
            </p>
            <div className="flex gap-1">
              {STUDIO_FILTERS.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  aria-pressed={filter === entry}
                  onClick={() => setFilter(entry)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[10px] tracking-wide",
                    filter === entry ? "bg-white/10 text-white" : "text-warm-muted hover:bg-white/[0.04] hover:text-warm",
                  )}
                >
                  {STUDIO_FILTER_LABELS[entry]}
                </button>
              ))}
            </div>
          </div>
          {slate.length === 0 ? (
            <EmptyState title="No games posted" description="Lines appear here once the books post them." />
          ) : (
            <div className="space-y-4">
              {slate.map((card) => (
                <StudioFaceOffCard key={card.game.id} league={league.id} card={card} date={dated} anchorId={night[0]?.game.id} />
              ))}
            </div>
          )}
        </div>
        <StudioDockedSlip games={cards.map((card) => card.game)} />
      </div>
    </StudioShell>
  );
}
