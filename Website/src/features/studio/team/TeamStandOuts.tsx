"use client";

import { Suspense } from "react";
import { StandOutList } from "@/components/ui/StandOutList";
import type { MatchupSample, SlateDate } from "@/data/types";
import { collegeTeamStandOuts } from "@/lib/research/standOuts/collegeTeam";
import { pickStandOuts } from "@/lib/research/standOuts/standOut";
import { teamStandOuts } from "@/lib/research/standOuts/team";
import type { CollegeTeamView } from "@/lib/research/studio/collegeTeam";
import type { TeamNight, TeamResultMarket } from "@/lib/research/team/teamLog";
import { STUDIO_TEAM_DEFAULTS } from "@/lib/routes";
import type { DatedGame } from "@/lib/search/destination";
import { defaultSlateDate } from "@/lib/slateDate";
import { useStudioDate } from "../studioParams";
import { linkedNight } from "./linkedNight";
import { useTeamView } from "./teamParams";

interface TeamStandOutsProps {
  teamId: string;
  dates: readonly SlateDate[];
  dated: readonly DatedGame[];
  nights: readonly TeamNight[];
  abbr: Readonly<Record<string, string>>;
  college: CollegeTeamView | null;
}

/**
 * The team page's stand-outs, from the same nights and the same URL choices
 * as the chart. Until the URL is read, this season's wins are the list.
 */
export function TeamStandOuts(props: TeamStandOutsProps) {
  const today = defaultSlateDate(props.dates);
  return (
    <Suspense fallback={<List {...props} date={today} market={STUDIO_TEAM_DEFAULTS.market} window={STUDIO_TEAM_DEFAULTS.window} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl(props: TeamStandOutsProps) {
  const { selectedDate } = useStudioDate(props.dates);
  const { market, window } = useTeamView();
  return <List {...props} date={selectedDate} market={market} window={window} />;
}

function List({
  teamId,
  dated,
  nights,
  abbr,
  college,
  date,
  market,
  window,
}: TeamStandOutsProps & { date: string; market: TeamResultMarket; window: MatchupSample }) {
  const next = linkedNight(teamId, nights, dated, date);
  const opponentId = next?.opponentId ?? null;
  const items = teamStandOuts(nights, window, market, opponentId, opponentId ? (abbr[opponentId] ?? opponentId.toUpperCase()) : null);
  return <StandOutList items={college ? pickStandOuts([items, collegeTeamStandOuts(college)]) : items} />;
}
