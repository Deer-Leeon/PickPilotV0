"use client";

import type { ComparisonWindow, Game, MatchupSample } from "@/data/types";
import { cn } from "@/lib/cn";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import type { ComparisonView } from "@/lib/research/studio/teamLines";
import { TeamComparison } from "../shared/comparison/TeamComparison";
import { nested } from "../shared/styles";
import { matchupAccents } from "../shared/teamAccent";
import { SampleControl } from "../shared/SampleControl";
import { SampleViews } from "../shared/SampleViews";
import { MatchupSection } from "./MatchupSection";
import { PositionalDuelMatrix } from "./PositionalDuelMatrix";
import { injuryReportShown, type StudioMatchupBundle } from "./studioDuel";

/** The positional duels, with Team comparison beside them from a wide section. */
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
  compare,
  onCompare,
  attack,
  onAttack,
}: {
  league: string;
  game: Game;
  bundle: StudioMatchupBundle;
  date?: string;
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
  teamWindow: ComparisonWindow;
  onTeamWindow: (window: ComparisonWindow) => void;
  compare: ComparisonView;
  onCompare: (view: ComparisonView) => void;
  attack: "away" | "home";
  onAttack: (side: "away" | "home") => void;
}) {
  const { awayTeam, homeTeam } = bundle;
  const colors = matchupAccents(game.away.team, game.home.team);
  const injuries = injuryReportShown(game, bundle) ? { away: bundle.awayInjuries, home: bundle.homeInjuries } : null;
  return (
    <div data-sample-root="lineups">
      <MatchupSection
        section="lineups"
        filters={
          <div data-sample-controls="">
            <SampleControl label="Lineups sample" value={sample} onChange={onSample} seasonLabel={seasonLabel} scope="lineups" />
          </div>
        }
      >
        <div className="@container">
          <div className="grid items-start gap-4 @3xl:grid-cols-2">
            <SampleViews scope="lineups" samples={MATCHUP_SAMPLES} first={sample} className="min-w-0">
              {(window) => (
                <PositionalDuelMatrix
                  league={league}
                  game={game}
                  date={date}
                  sample={window}
                  status={bundle.rosters.lineupStatus}
                  awayStarters={bundle.awayStarters}
                  homeStarters={bundle.homeStarters}
                  injuries={injuries}
                />
              )}
            </SampleViews>
            {awayTeam && homeTeam ? (
              <TeamComparison
                className={cn(nested, "p-5")}
                away={{ abbr: game.away.team.abbr, profile: awayTeam.profile, color: colors.away }}
                home={{ abbr: game.home.team.abbr, profile: homeTeam.profile, color: colors.home }}
                window={teamWindow}
                onWindow={onTeamWindow}
                seasonLabel={seasonLabel}
                view={compare}
                onView={onCompare}
                attack={attack}
                onAttack={onAttack}
              />
            ) : null}
          </div>
        </div>
      </MatchupSection>
    </div>
  );
}
