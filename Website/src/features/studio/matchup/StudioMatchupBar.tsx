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
 * The game header that stays at the top of the Matchup page: who plays and
 * when, the sample every section reads, and a shortcut to each section. Once
 * the full lines card has scrolled away, a slim copy of the main prices shows
 * under it. That row floats over the page, so its coming and going never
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
    <div ref={header} className="sticky top-0 z-20 bg-canvas">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-3 sm:gap-x-6">
        <div className="flex min-w-0 items-center gap-x-4">
          <h1 className="flex min-w-0 items-center gap-2.5">
            <span className="sr-only">
              {game.away.team.fullName} ({formatRecord(game.away.record)}) at {game.home.team.fullName} ({formatRecord(game.home.record)})
            </span>
            <BarTeam team={game.away} />
            <span aria-hidden="true" className="text-body font-medium text-fg-subtle">
              @
            </span>
            <BarTeam team={game.home} />
          </h1>
          {/* On a phone the crumb above gives the tip and the lines card the records, so the header keeps to one line. */}
          <div className="hidden sm:block">
            <StudioTipMark startsAt={game.startsAt} network={game.network} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn(fieldLabel, "hidden sm:inline")}>
            <Term {...explain("SAMPLE")}>Sample</Term>
          </span>
          <SegmentedControl label="Sample" options={MATCHUP_SAMPLE_OPTIONS} value={view.window} onChange={onSample} font="sans" />
        </div>
      </div>
      <SectionNav label="Matchup sections" items={SECTION_ITEMS} active={active} elementId={sectionElementId} onSelect={jump} className="mt-1" />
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
      <span className="hidden text-label text-fg-muted tabular-nums sm:inline">{formatRecord(team.record)}</span>
    </span>
  );
}
