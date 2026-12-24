"use client";

import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import { SideScroller } from "@/components/ui/SideScroller";
import { ToggleChip } from "@/components/ui/ToggleChip";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { COLLEGE_SHOW_LABELS, type CollegeShow } from "@/lib/research/studio/studioSlate";

const ALL_CONFERENCES = "";

/** College Games filters: combining chips, and a conference list in the existing menu. */
export function StudioCollegeGamesFilters({
  shows,
  available,
  conference,
  conferences,
  onShows,
  onConference,
  onAll,
}: {
  shows: readonly CollegeShow[];
  available: readonly CollegeShow[];
  conference: string | null;
  conferences: readonly string[];
  onShows: (next: readonly CollegeShow[]) => void;
  onConference: (next: string | null) => void;
  onAll: () => void;
}) {
  const look = usePhoneLook();
  const chip = touchClass(look, "max-sm:inline-flex max-sm:min-h-11 max-sm:min-w-11 max-sm:items-center max-sm:justify-center");
  const allOn = shows.length === 0 && conference === null;
  const toggle = (show: CollegeShow, on: boolean) => {
    onShows(on ? [...shows, show] : shows.filter((entry) => entry !== show));
  };
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
      <SideScroller className="min-w-0 max-w-full">
        <div role="group" aria-label="Show games" className="flex w-max items-center gap-2">
          <ToggleChip pressed={allOn} onChange={(on) => (on ? onAll() : undefined)} className={chip}>
            All
          </ToggleChip>
          {available.map((show) => (
            <ToggleChip key={show} pressed={shows.includes(show)} onChange={(on) => toggle(show, on)} className={chip}>
              {COLLEGE_SHOW_LABELS[show]}
            </ToggleChip>
          ))}
        </div>
      </SideScroller>
      {conferences.length > 0 ? (
        <ChoiceMenu
          label="Conference"
          triggerLabel="Conference"
          value={conference ?? ALL_CONFERENCES}
          onSelect={(next) => onConference(next === ALL_CONFERENCES ? null : next)}
          options={[{ value: ALL_CONFERENCES, label: "All conferences" }, ...conferences.map((name) => ({ value: name, label: name }))]}
          sheetSize="tall"
          className={touchClass(look, "max-sm:min-h-11 max-sm:min-w-11")}
        >
          {conference ?? "Conference"}
        </ChoiceMenu>
      ) : null}
    </div>
  );
}
