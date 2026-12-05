"use client";

import { TeamLogo } from "@/components/media/TeamLogo";
import { MiniFlight } from "@/components/research/map/MiniFlight";
import { ButtonTabs } from "@/components/ui/Tabs";
import type { Game, GameTeam, SlateDate } from "@/data/types";
import { formatRecord, formatTipTime, formatWeekdayDate } from "@/lib/format";
import { travelLine } from "@/lib/map/flightTip";
import { GAME_SECTION_LABELS, GAME_SECTIONS, type GameSection } from "@/lib/routes";

interface MatchupHeaderProps {
  game: Game;
  date: SlateDate | undefined;
  section: GameSection;
  onSection: (section: GameSection) => void;
}

const SECTION_TABS = GAME_SECTIONS.map((value) => ({ value, label: GAME_SECTION_LABELS[value] }));

/**
 * The game in view and its four sections. From a medium page the whole header
 * stays at the top. On a phone the teams scroll away and only the section tabs stick.
 */
export function MatchupHeader({ game, date, section, onSection }: MatchupHeaderProps) {
  const travel = travelLine(game);
  return (
    <header className="z-30 shrink-0 bg-canvas px-3 sm:px-4 @3xl:sticky @3xl:top-0">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          <Team team={game.away} />
          <span className="text-label text-fg-muted">at</span>
          <Team team={game.home} />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-fg-muted tabular-nums @3xl:ml-auto">
          <span>
            {date?.isToday ? "Today" : formatWeekdayDate(game.date)} · {formatTipTime(game.startsAt)}
          </span>
          <span className="rounded-full bg-control px-2 py-0.5 text-fg">{game.network}</span>
          {travel ? (
            <span className="inline-flex items-center gap-2">
              <MiniFlight game={game} className="h-5 w-9" />
              {travel}
            </span>
          ) : null}
        </div>
      </div>
      <div className="sticky top-0 z-30 bg-canvas py-2 @3xl:static @3xl:py-0">
        <ButtonTabs label="Matchup sections" tabs={SECTION_TABS} value={section} onChange={onSection} size="md" />
      </div>
    </header>
  );
}

function Team({ team }: { team: GameTeam }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <TeamLogo team={team.team} className="size-8" />
      <span className="min-w-0">
        <span className="block text-name font-semibold text-fg">{team.team.fullName}</span>
        <span className="block font-mono text-label text-fg-muted tabular-nums">{formatRecord(team.record)}</span>
      </span>
    </span>
  );
}
