"use client";

import { Suspense, type ReactNode } from "react";
import { PreviewStyleSwitch, PreviewWordmark } from "@/components/preview/PreviewChrome";
import { HeaderPillGroup, headerPillClass } from "@/components/shell/HeaderChoiceGroup";
import type { League } from "@/data/types";
import { routes } from "@/lib/routes";
import { STUDIO_PALETTE_LABELS, STUDIO_PALETTES, useStudioPalette, withStudioPalette, type StudioPalette } from "../studioParams";
import { StudioLeagueMenu, StudioLeagueMenuFallback } from "./StudioLeagueMenu";
import { StudioNavProgress } from "./StudioPending";

/** One pair of choices. The selected one is filled, and the group has no name beside it. */
function HeaderToggle<T extends string>({
  label,
  value,
  options,
  onChange,
  trigger,
}: {
  label: string;
  value: T;
  options: readonly { id: T; label: ReactNode }[];
  onChange: (id: T) => void;
  /** Marks the buttons that open the side panel, so focus can return to them. */
  trigger?: boolean;
}) {
  return (
    <HeaderPillGroup label={label}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            data-panel-trigger={trigger ? option.id : undefined}
            onClick={() => onChange(option.id)}
            className={headerPillClass(selected)}
          >
            {option.label}
          </button>
        );
      })}
    </HeaderPillGroup>
  );
}

/** Original and Harbor, with no name beside the pair. */
function ColorsToggle({ palette, onChange }: { palette: StudioPalette; onChange: (palette: StudioPalette) => void }) {
  const options = STUDIO_PALETTES.map((id) => ({ id, label: STUDIO_PALETTE_LABELS[id] }));
  return <HeaderToggle label="Colors" value={palette} options={options} onChange={onChange} />;
}

/**
 * The top bar, the same on every Studio page and on the map. Original and
 * Harbor share one pill, then Studio and Broadcast share the next, at the right edge.
 * On a phone the wordmark and league chip give way to the mark's menu (Games
 * and the leagues), so both pills fit whole at 360px.
 */
export function StudioHeader({ league, leagues }: { league: League; leagues: readonly League[] }) {
  const { palette, selectPalette } = useStudioPalette();
  return (
    <header className="relative z-40 box-content flex h-14 shrink-0 flex-nowrap items-center gap-2 border-b border-border bg-panel px-2 pt-safe sm:gap-3 sm:px-4">
      <div className="sm:hidden">
        <Suspense fallback={<StudioLeagueMenuFallback />}>
          <StudioLeagueMenu league={league} leagues={leagues} palette={palette} />
        </Suspense>
      </div>
      <div className="hidden items-center gap-3 sm:flex">
        <PreviewWordmark href={withStudioPalette(routes.studioGames(league.id), palette)} className="text-fg" />
        <span className="shrink-0 rounded-full bg-fg px-2.5 py-1 text-caption font-semibold text-canvas">{league.name}</span>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <ColorsToggle palette={palette} onChange={selectPalette} />
        <Suspense fallback={null}>
          <PreviewStyleSwitch tone="studio" bare />
        </Suspense>
      </div>
      <StudioNavProgress />
    </header>
  );
}
