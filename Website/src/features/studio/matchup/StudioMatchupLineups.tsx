"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Game, MatchupSample, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { STAT_WINDOWS } from "@/lib/research/matchup";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { sampleOptions } from "@/lib/research/sample";
import { groupTitle, nested } from "../shared/styles";
import { teamAccent } from "../shared/teamAccent";
import { MatchupSampleControl } from "./MatchupSampleControl";
import { SampleViews } from "./SampleViews";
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
  return (
    <div data-sample-root="lineups">
      <MatchupSection
        section="lineups"
        filters={
          <div data-sample-controls="">
            <MatchupSampleControl label="Lineups sample" value={sample} onChange={onSample} seasonLabel={seasonLabel} scope="lineups" />
          </div>
        }
      >
        <div className="@container">
          <div className="grid items-start gap-4 @3xl:grid-cols-2">
            <SampleViews scope="lineups" samples={MATCHUP_SAMPLES} className="min-w-0">
              {(window) => (
                <PositionalDuelMatrix
                  league={league}
                  game={game}
                  date={date}
                  sample={window}
                  status={bundle.rosters.lineupStatus}
                  awayStarters={bundle.awayStarters}
                  homeStarters={bundle.homeStarters}
                />
              )}
            </SampleViews>
            {awayTeam && homeTeam ? (
              <section data-sample-root="team" className={cn(nested, "min-w-0 p-5")}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className={groupTitle}>Team efficiency</h3>
                  <div data-sample-controls="">
                    <SegmentedControl
                      label="Team efficiency sample"
                      options={sampleOptions(STAT_WINDOWS)}
                      value={teamWindow}
                      onChange={onTeamWindow}
                      font="sans"
                      scope="team"
                    />
                  </div>
                </div>
                <SampleViews scope="team" samples={STAT_WINDOWS}>
                  {(window) => (
                    <StudioTeamEfficiency
                      game={game}
                      awayTeam={awayTeam}
                      homeTeam={homeTeam}
                      sample={window}
                      awayColor={teamAccent(game.away.team)}
                      homeColor={teamAccent(game.home.team)}
                    />
                  )}
                </SampleViews>
              </section>
            ) : null}
          </div>
        </div>
      </MatchupSection>
    </div>
  );
}
