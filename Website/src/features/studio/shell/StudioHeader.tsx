"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PreviewStyleSwitch, PreviewWordmark } from "@/components/preview/PreviewChrome";
import { HeaderPillGroup, headerPillClass } from "@/components/shell/HeaderChoiceGroup";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import type { League } from "@/data/types";
import { routes } from "@/lib/routes";
import { STUDIO_PALETTE_LABELS, STUDIO_PALETTES, useStampStudio, useStudioPalette, type StudioPalette } from "../studioParams";
import { StudioLeagueMenu, StudioLeagueMenuFallback } from "./StudioLeagueMenu";
import { StudioNavProgress } from "./StudioPending";
import { StudioSports, StudioSportsFallback } from "./StudioSports";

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

/** Mockups, to the right of Broadcast. Shown only when the server passed a local address. */
function MockupsLink({ href }: { href: string }) {
  const pathname = usePathname();
  const stamp = useStampStudio();
  const current = pathname.includes("/studio/mockups");
  return (
    <div className="flex h-7 shrink-0 items-center rounded-full bg-raised p-px sm:p-0.5">
      <Link href={stamp(href)} aria-current={current ? "page" : undefined} className={cn("font-semibold whitespace-nowrap", headerPillClass(current))}>
        Mockups
      </Link>
    </div>
  );
}

/**
 * The top bar, the same on every Studio page and on the map. From 640px the
 * wordmark and the sports sit at the left. NBA and CBB switch leagues; the
 * other sports are shown and do not open a page. On a phone that row is the
 * banner of the mark's menu, because the bar is already full at 360px.
 * Original and Harbor, then Studio and Broadcast, sit at the right edge,
 * and the groups sit closer so they fit whole at 360px. On the local
 * workbench, Mockups follows Broadcast, and that cluster can scroll on a phone.
 */
export function StudioHeader({
  league,
  leagues,
  search,
  mockupsHref = null,
}: {
  league: League;
  leagues: readonly League[];
  search?: ReactNode;
  /** Set on the local workbench. Null hides the control. */
  mockupsHref?: string | null;
}) {
  const { palette, selectPalette } = useStudioPalette();
  const stamp = useStampStudio();
  const tools = (
    <>
      <ColorsToggle palette={palette} onChange={selectPalette} />
      <Suspense fallback={null}>
        <PreviewStyleSwitch />
      </Suspense>
      {mockupsHref ? <MockupsLink href={mockupsHref} /> : null}
    </>
  );
  return (
    <header className="relative z-40 box-content flex h-14 shrink-0 flex-nowrap items-center gap-1 border-b border-border bg-panel px-1 pt-safe sm:gap-3 sm:px-4">
      <div className="sm:hidden">
        <Suspense fallback={<StudioLeagueMenuFallback />}>
          <StudioLeagueMenu league={league} leagues={leagues} />
        </Suspense>
      </div>
      <div className="hidden min-w-0 flex-1 items-center gap-3 sm:flex">
        <PreviewWordmark href={stamp(routes.studioGames(league.id))} className="text-fg" />
        <Suspense fallback={<StudioSportsFallback activeId={league.id} className="flex-1" />}>
          <StudioSports activeId={league.id} leagueIds={leagues.map((entry) => entry.id)} className="flex-1" />
        </Suspense>
      </div>
      <div className="ml-auto flex min-w-0 items-center gap-0.5 sm:shrink-0 sm:gap-2">
        {search}
        {mockupsHref ? (
          <SideScroller className="min-w-0 sm:contents">
            <div className="flex w-max items-center gap-0.5 sm:contents sm:gap-2">{tools}</div>
          </SideScroller>
        ) : (
          tools
        )}
      </div>
      <StudioNavProgress />
    </header>
  );
}
