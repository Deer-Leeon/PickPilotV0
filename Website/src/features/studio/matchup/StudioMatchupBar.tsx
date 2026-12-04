"use client";

import { useRef, type RefObject } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { SectionNav } from "@/components/ui/SectionNav";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Term } from "@/components/ui/Term";
import type { Game, GameTeam, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import { explain } from "@/lib/glossary";
import type { StudioMatchupView } from "@/lib/routes";
import { MATCHUP_SAMPLE_OPTIONS } from "../shared/sampleOptions";
import { StudioTipMark } from "../shared/StudioTipMark";
import { fieldLabel } from "../shared/styles";
import { SECTION_ITEMS, sectionElementId } from "./matchupOptions";
import { StudioMainLinesStrip } from "./StudioMainLinesStrip";
import { useMatchupSections } from "./useMatchupSections";

/**
 * The game header that stays at the top of the Matchup page. The teams, the
 * tip and the section shortcuts share one row, with the sample at the end.
 * Once the full lines card has scrolled away, a one-line copy of the main
 * prices shows under that row. The line floats over the page, so it never
 * moves what is being read.
 */
export function StudioMatchupBar({
  league,
  game,
  date,
  view,
  onSample,
  container,
  mainLines,
}: {
  league: string;
  game: Game;
  /** The slate date in view, tonight included. */
  date: string;
  view: Omit<StudioMatchupView, "section">;
  onSample: (sample: StatWindow) => void;
  container: RefObject<HTMLElement | null>;
  mainLines: RefObject<HTMLElement | null>;
}) {
  const header = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const { active, past, jump } = useMatchupSections({ container, header, overlay, mainLines, gameId: game.id, date, view });

  return (
    <div ref={header} className="@container sticky top-0 z-20 bg-canvas">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 sm:flex-nowrap @5xl:gap-x-6">
        <div className="flex min-w-0 shrink-0 items-center gap-x-3 @5xl:gap-x-4">
          <h1 className="flex min-w-0 items-center gap-2">
            <span className="sr-only">
              {game.away.team.fullName} ({formatRecord(game.away.record)}) at {game.home.team.fullName} ({formatRecord(game.home.record)})
            </span>
            <BarTeam team={game.away} />
            <span aria-hidden="true" className="text-body font-medium text-fg-subtle">
              @
            </span>
            <BarTeam team={game.home} />
          </h1>
          {/* On a phone the crumb above gives the tip. The window and network return once the row can hold every shortcut. */}
          <div className="hidden sm:block @5xl:hidden">
            <StudioTipMark startsAt={game.startsAt} network={game.network} brief />
          </div>
          <div className="hidden @5xl:block">
            <StudioTipMark startsAt={game.startsAt} network={game.network} />
          </div>
        </div>
        <SectionNav
          label="Matchup sections"
          items={SECTION_ITEMS}
          active={active}
          elementId={sectionElementId}
          onSelect={jump}
          className="order-last w-full sm:order-none sm:w-auto sm:shrink-0"
        />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <span className={cn(fieldLabel, "hidden lg:inline")}>
            <Term {...explain("SAMPLE")}>Sample</Term>
          </span>
          <SegmentedControl label="Sample" options={MATCHUP_SAMPLE_OPTIONS} value={view.window} onChange={onSample} font="sans" />
        </div>
      </div>
      <div
        ref={overlay}
        aria-hidden={!past}
        inert={!past}
        className={cn("absolute inset-x-0 top-full bg-canvas transition-opacity duration-150", past ? "opacity-100" : "invisible opacity-0")}
      >
        <StudioMainLinesStrip league={league} game={game} />
      </div>
    </div>
  );
}

function BarTeam({ team }: { team: GameTeam }) {
  return (
    <span aria-hidden="true" className="flex items-center gap-2">
      <TeamLogo team={team.team} className="size-7!" />
      <span className="font-display text-title font-bold tracking-tight text-fg uppercase">{team.team.abbr}</span>
      <span className="hidden text-label text-fg-muted tabular-nums @5xl:inline">{formatRecord(team.record)}</span>
    </span>
  );
}
