"use client";

import { useRef, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { League, SlateDate } from "@/data/types";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { formatWeekdayDate } from "@/lib/format";
import {
  STUDIO_FILTER_LABELS,
  availableCollegeShows,
  matchesCollegeFilters,
  matchesStudioFilter,
  nightConferences,
  nightHasClose,
  nightHasNational,
  type StudioFilter,
} from "@/lib/research/studio/studioSlate";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { StudioFaceOffCard, type StudioCardData } from "./StudioFaceOffCard";
import { StudioCollegeGamesFilters } from "./StudioCollegeGamesFilters";
import { StudioSlateHeader } from "../shared/StudioSlateGrid";
import { DataAge } from "../shared/DataAge";
import { pageTitle } from "../shared/styles";
import { useStudioCollegeGamesFilters, useStudioDate } from "../studioParams";

function nbaFilterOptions(night: readonly StudioCardData[]) {
  const games = night.map((card) => card.game);
  const options: { value: StudioFilter; label: string }[] = [{ value: "all", label: STUDIO_FILTER_LABELS.all }];
  if (nightHasNational(games)) options.push({ value: "national", label: STUDIO_FILTER_LABELS.national });
  if (nightHasClose(games)) options.push({ value: "close", label: STUDIO_FILTER_LABELS.close });
  return options;
}

/** The games workspace: face-off cards for the date in the URL. */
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
  const college = league.id === "cbb";
  const collegeFilters = useStudioCollegeGamesFilters();
  const [filter, setFilter] = useState<StudioFilter>("all");
  const chooseDate = (next: string) => {
    // That night's games are loaded with the page, so the date has to be asked for again.
    selectDate(next, { shallow: false, scroll: false });
  };
  const night = cards.filter((card) => card.game.date === selectedDate).sort((a, b) => a.game.startsAt.localeCompare(b.game.startsAt));
  const nightGames = night.map((card) => card.game);
  const available = availableCollegeShows(nightGames);
  const shows = collegeFilters.shows.filter((show) => available.includes(show));
  const conferences = nightConferences(nightGames);
  const conference = collegeFilters.conference && conferences.includes(collegeFilters.conference) ? collegeFilters.conference : null;
  const nbaOptions = nbaFilterOptions(night);
  const nbaFilter = nbaOptions.some((option) => option.value === filter) ? filter : "all";
  const slate = night.filter((card) => (college ? matchesCollegeFilters(card.game, shows, conference) : matchesStudioFilter(card.game, nbaFilter)));
  const filtered = college ? shows.length > 0 || conference !== null : nbaFilter !== "all";
  const date = dates.find((entry) => entry.date === selectedDate);
  const dated = date && !date.isToday ? date.date : undefined;
  const scroller = useRef<HTMLDivElement>(null);
  useScrollMemory(scroller);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-canvas">
      <StudioPageHeader dates={dates} selectedDate={selectedDate} onSelectDate={chooseDate} />
      {/* No top padding: the board's sticky header would stop short of the edge by that much. */}
      <div ref={scroller} data-page-scroller className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 sm:px-6">
        <div className="mt-3 mb-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className={pageTitle}>
              {date?.live ? "Tonight's slate" : date ? formatWeekdayDate(date.date) : "Slate"}
              <span className="text-fg-muted">
                {" "}· {slate.length} {slate.length === 1 ? "game" : "games"}
              </span>
            </h1>
            <DataAge kind="odds" games={slate.map((card) => card.game)} />
          </div>
          {college ? (
            <StudioCollegeGamesFilters
              shows={shows}
              available={available}
              conference={conference}
              conferences={conferences}
              onShows={collegeFilters.selectShows}
              onConference={collegeFilters.selectConference}
              onAll={collegeFilters.clearFilters}
            />
          ) : (
            <SegmentedControl label="Show games" options={nbaOptions} value={nbaFilter} onChange={setFilter} font="sans" />
          )}
        </div>
        <StudioSlateHeader className="sticky top-0 z-10 hidden bg-canvas py-2 sm:block" />
        {slate.length === 0 ? (
          <EmptyState
            className="mt-2 rounded-xl bg-card"
            title={night.length === 0 ? "No games posted" : filtered ? "No games match this filter" : "No games posted"}
            description={night.length === 0 || !filtered ? "Lines appear here once the books post them." : "Choose All to see the full slate."}
          />
        ) : (
          <div className="mt-1 space-y-4">
            {slate.map((card) => (
              <StudioFaceOffCard key={card.game.id} league={league.id} card={card} date={dated} anchorId={night[0]?.game.id} nextSlate={date?.isToday === true} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
