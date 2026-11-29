"use client";

import type { League, SlateDate } from "@/data/types";
import { StudioShell } from "./StudioShell";
import { useStudioDate } from "./studioParams";

/** A studio tab that is not built yet. The shell stays, and the workspace stays empty. */
export function StudioEmptyScreen({
  league,
  dates,
  active,
}: {
  league: League;
  dates: readonly SlateDate[];
  active: "matchup" | "props" | "leaders";
}) {
  const { selectedDate, selectDate } = useStudioDate(dates);
  return (
    <StudioShell league={league} active={active} dates={dates} selectedDate={selectedDate} onSelectDate={selectDate}>
      <div className="min-h-0 flex-1" />
    </StudioShell>
  );
}
