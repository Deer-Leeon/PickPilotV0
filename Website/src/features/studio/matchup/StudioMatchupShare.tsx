import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { ClubShare, GameTeam, MatchupSample } from "@/data/types";
import { MATCHUP_SAMPLES, matchupSampleOptions } from "@/lib/research/matchupSamples";
import {
  clubShareSplit,
  SHARE_STAT_LABELS,
  SHARE_STATS,
  shareBreakdown,
  threesUnrecorded,
  type ShareStat,
} from "@/lib/research/studio/scoringShare";
import { SampleViews } from "../shared/SampleViews";
import { ShareFigure } from "../shared/share/ShareFigure";
import { nested } from "../shared/styles";
import { SampleControl } from "../shared/SampleControl";
import { MatchupSection } from "./MatchupSection";

const STAT_OPTIONS = SHARE_STATS.map((stat) => ({ value: stat, label: SHARE_STAT_LABELS[stat].option }));

/**
 * Both teams' share of points, rebounds, assists or threes in the sample, each a
 * donut with the table beside it. Every sample and stat is drawn, so both
 * switches work before the page's scripts attach.
 */
export function StudioMatchupShare({
  gameAway,
  gameHome,
  away,
  home,
  sample,
  seasonLabel,
  onSample,
  stat,
  onStat,
}: {
  gameAway: GameTeam;
  gameHome: GameTeam;
  away: ClubShare | null;
  home: ClubShare | null;
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
  stat: ShareStat;
  onStat: (stat: ShareStat) => void;
}) {
  const sampleLabels = new Map(matchupSampleOptions(seasonLabel).map((option) => [option.value, option.label]));
  return (
    <div data-sample-root="share">
      <div data-sample-root="dist">
        <MatchupSection
          section="share"
          controls={
            <div data-sample-controls="">
              <SegmentedControl label="Share stat" options={STAT_OPTIONS} value={stat} onChange={onStat} font="sans" scope="dist" />
            </div>
          }
          filters={
            <div data-sample-controls="">
              <SampleControl label="Scoring share sample" value={sample} onChange={onSample} seasonLabel={seasonLabel} scope="share" />
            </div>
          }
        >
          <SampleViews scope="share" samples={MATCHUP_SAMPLES}>
            {(window) => (
              <SampleViews scope="dist" samples={SHARE_STATS}>
                {(shown) => (
                  <div className="@container">
                    <div className="grid items-start gap-4 @3xl:grid-cols-2">
                      <TeamShare team={gameAway} share={away} sample={window} stat={shown} sampleLabel={sampleLabels.get(window) ?? window} />
                      <TeamShare team={gameHome} share={home} sample={window} stat={shown} sampleLabel={sampleLabels.get(window) ?? window} />
                    </div>
                  </div>
                )}
              </SampleViews>
            )}
          </SampleViews>
        </MatchupSection>
      </div>
    </div>
  );
}

function TeamShare({
  team,
  share,
  sample,
  stat,
  sampleLabel,
}: {
  team: GameTeam;
  share: ClubShare | null;
  sample: MatchupSample;
  stat: ShareStat;
  sampleLabel: string;
}) {
  const labels = SHARE_STAT_LABELS[stat];
  const packed = share?.[sample] ?? null;
  if (!packed) {
    return <p className={`${nested} p-5 text-body text-fg-muted`}>{team.team.abbr} has no games in this sample.</p>;
  }
  if (stat === "fg3" && threesUnrecorded(packed.players)) {
    return <p className={`${nested} p-5 text-body text-fg-muted`}>Threes were not in the saved box scores.</p>;
  }
  const rows = shareBreakdown(clubShareSplit(packed.players, stat));
  if (rows.length === 0) {
    return (
      <p className={`${nested} p-5 text-body text-fg-muted`}>
        {team.team.abbr} has no {labels.noun} in this sample.
      </p>
    );
  }
  return (
    <section className={`${nested} @container min-w-0 p-5`}>
      <h4 className="mb-4 text-label font-semibold text-fg">{team.team.abbr}</h4>
      <ShareFigure
        rows={rows}
        statLabel={labels.head}
        caption={
          <p className="mt-4 text-caption text-fg-subtle">
            Share of {labels.noun} · {sampleLabel}
          </p>
        }
      />
    </section>
  );
}
