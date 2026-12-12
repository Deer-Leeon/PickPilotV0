"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SourceMark } from "@/components/ui/SourceMark";
import type { Game, MatchupSample, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { STAT_WINDOWS } from "@/lib/research/matchup";
import { sampleOptions } from "@/lib/research/sample";
import { groupTitle, nested } from "../shared/styles";
import { teamAccent } from "../shared/teamAccent";
import { MatchupSampleControl } from "./MatchupSampleControl";
import { MatchupSection } from "./MatchupSection";
import { PositionalDuelMatrix } from "./PositionalDuelMatrix";
import { StudioTeamEfficiency } from "./StudioTeamEfficiency";
import type { StudioMatchupBundle } from "./studioDuel";

/** The positional duels, with team efficiency beside them from a wide section. */
export function StudioMatchupLineups({
  league,
  game,
  bundle,
  date,
  sample,
  seasonLabel,
  onSample,
  teamWindow,
  onTeamWindow,
}: {
  league: string;
  game: Game;
  bundle: StudioMatchupBundle;
  date?: string;
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
  teamWindow: StatWindow;
  onTeamWindow: (window: StatWindow) => void;
}) {
  const { awayTeam, homeTeam } = bundle;
  const posted = bundle.awayStarters.length > 0 || bundle.homeStarters.length > 0;
  return (
    <MatchupSection
      section="lineups"
      mark={posted ? <SourceMark source="pulled" /> : false}
      filters={<MatchupSampleControl label="Lineups sample" value={sample} onChange={onSample} seasonLabel={seasonLabel} />}
    >
      <div className="@container">
        <div className="grid items-start gap-4 @3xl:grid-cols-2">
        <div className="min-w-0">
          <PositionalDuelMatrix
            league={league}
            game={game}
            date={date}
            sample={sample}
            status={bundle.rosters.lineupStatus}
            awayStarters={bundle.awayStarters}
            homeStarters={bundle.homeStarters}
          />
        </div>
        {awayTeam && homeTeam ? (
          <section className={cn(nested, "min-w-0 p-5")}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className={groupTitle}>Team efficiency</h3>
              <SegmentedControl label="Team efficiency sample" options={sampleOptions(STAT_WINDOWS)} value={teamWindow} onChange={onTeamWindow} font="sans" />
            </div>
            <StudioTeamEfficiency
              game={game}
              awayTeam={awayTeam}
              homeTeam={homeTeam}
              sample={teamWindow}
              awayColor={teamAccent(game.away.team)}
              homeColor={teamAccent(game.home.team)}
            />
          </section>
        ) : null}
        </div>
      </div>
    </MatchupSection>
  );
}
