"use client";

import { useRef } from "react";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { teamSample, teamStreak } from "@/lib/research/team/teamLog";
import { useMatchupHref } from "../shared/useMatchupHref";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { useStudioDate } from "../studioParams";
import { linkedNight } from "./linkedNight";
import type { StudioTeamData } from "./loadTeam";
import { StudioCollegeTeamScreen } from "./StudioCollegeTeamScreen";
import { TeamHero, TeamNextGame, TeamResultBlock, teamSummary } from "./TeamChrome";
import { TeamRanks } from "./TeamRanks";
import { useTeamView } from "./teamParams";

/** One club: the record, the next game, the result chart and log, and this season's ranks. */
export function StudioTeamScreen(data: StudioTeamData) {
  if (data.college) return <StudioCollegeTeamScreen {...data} college={data.college} />;
  return <NbaTeamScreen {...data} />;
}

function NbaTeamScreen({ league, team, record, dates, dated, nights, profile, abbr }: StudioTeamData) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const { market, window, ranks, setMarket, setWindow, setRanks } = useTeamView();
  const matchupHref = useMatchupHref(league.id);
  const page = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  const next = linkedNight(team.id, nights, dated, selectedDate);
  const sample = teamSample(nights, window, window === "h2h" ? (next?.opponentId ?? null) : null);
  const summary = teamSummary(record, teamStreak(nights));

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <StudioPageHeader dates={dates} selectedDate={selectedDate} onSelectDate={selectDate} />
      <div ref={page} data-page-scroller className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-6 px-4 py-4 sm:px-6">
          <TeamHero team={team} summary={summary} />
          {next ? <TeamNextGame night={next} dated={dated} today={today} abbr={abbr} href={matchupHref} /> : null}
          <TeamResultBlock sample={sample} market={market} window={window} seasonLabel={league.seasonShortLabel} abbr={abbr} onMarket={setMarket} onWindow={setWindow} />
          <TeamRanks profile={profile} ranks={ranks} teamCount={league.teamCount} onRanks={setRanks} />
        </div>
      </div>
    </div>
  );
}
