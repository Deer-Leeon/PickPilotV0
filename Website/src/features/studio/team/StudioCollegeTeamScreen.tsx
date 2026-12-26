"use client";

import { useRef } from "react";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { COLLEGE_LINEUP_SAMPLES } from "@/lib/research/matchupSamples";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { CollegeTeamView } from "@/lib/research/studio/collegeTeam";
import { teamSample, teamStreak } from "@/lib/research/team/teamLog";
import { LastFiveClub } from "../shared/LastFiveLists";
import { SplitsClub } from "../shared/SplitsClub";
import { sectionTitle } from "../shared/styles";
import { Top25Club } from "../shared/Top25Club";
import { useMatchupHref } from "../shared/useMatchupHref";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { useStudioDate } from "../studioParams";
import { linkedNight } from "./linkedNight";
import type { StudioTeamData } from "./loadTeam";
import { TeamHero, TeamNextGame, TeamResultBlock, teamSummary } from "./TeamChrome";
import { TeamFigures } from "./TeamFigures";
import { useTeamView } from "./teamParams";

/** One college club: record, next or last game, last five, box figures, Top 25 and venue splits. */
export function StudioCollegeTeamScreen({ league, team, record, dates, dated, nights, abbr, college }: StudioTeamData & { college: CollegeTeamView }) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const { market, window, setMarket, setWindow } = useTeamView();
  const matchupHref = useMatchupHref(league.id);
  const page = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  const next = linkedNight(team.id, nights, dated, selectedDate);
  const sampleWindow = window === "prior" ? "season" : window;
  const sample = teamSample(nights, sampleWindow, sampleWindow === "h2h" ? (next?.opponentId ?? null) : null);
  const summary = teamSummary(record, teamStreak(nights));

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <StudioPageHeader dates={dates} selectedDate={selectedDate} onSelectDate={selectDate} />
      <div ref={page} data-page-scroller className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-6 px-4 py-4 sm:px-6">
          <TeamHero team={team} summary={summary} rank={college.rank} />
          {next ? <TeamNextGame night={next} dated={dated} today={today} abbr={abbr} href={matchupHref} /> : null}
          <TeamResultBlock
            sample={sample}
            market={market}
            window={sampleWindow}
            seasonLabel={league.seasonShortLabel}
            samples={COLLEGE_LINEUP_SAMPLES}
            abbr={abbr}
            onMarket={setMarket}
            onWindow={setWindow}
          />
          <section className="@container flex flex-col gap-3 rounded-xl bg-card p-4">
            <h2 className={sectionTitle}>Last five</h2>
            <LastFiveClub club={college.lastFive} onRaised named={false} empty="No finished games." />
          </section>
          <div className="rounded-xl bg-card p-4">
            <TeamFigures figures={college.figures} />
          </div>
          <section {...flashKey(standOutTargets.top25)} className="@container flex flex-col gap-3 rounded-xl bg-card p-4">
            <h2 className={sectionTitle}>Top 25</h2>
            <Top25Club club={college.top25} named={false} />
          </section>
          <section className="@container flex flex-col gap-3 rounded-xl bg-card p-4">
            <h2 className={sectionTitle}>Venue splits</h2>
            <SplitsClub club={college.splits} named={false} />
          </section>
        </div>
      </div>
    </div>
  );
}
