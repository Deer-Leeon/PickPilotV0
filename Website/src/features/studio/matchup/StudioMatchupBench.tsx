import type { BenchSample, Game } from "@/data/types";
import { BENCH_SAMPLES } from "@/lib/research/benchDepth";
import { matchupSampleOptions } from "@/lib/research/matchupSamples";
import { BenchClub } from "../shared/bench/BenchClub";
import { nested } from "../shared/styles";
import { matchupAccents } from "../shared/teamAccent";
import { SampleControl } from "../shared/SampleControl";
import { SampleViews } from "../shared/SampleViews";
import { MatchupSection } from "./MatchupSection";
import type { StudioMatchupBundle } from "./studioDuel";

/**
 * Both clubs' starters against their bench, over the last 10 games or the season,
 * from games before this one. Both samples are drawn, so the switch works before
 * the page's scripts attach.
 */
export function StudioMatchupBench({
  game,
  bundle,
  sample,
  seasonLabel,
  onSample,
}: {
  game: Game;
  bundle: StudioMatchupBundle;
  sample: BenchSample;
  seasonLabel: string;
  onSample: (sample: BenchSample) => void;
}) {
  const labels = new Map(matchupSampleOptions(seasonLabel).map((option) => [option.value, option.label]));
  const colors = matchupAccents(game.away.team, game.home.team);
  const { depth } = bundle;
  return (
    <div data-sample-root="bench">
      <MatchupSection
        section="bench"
        filters={
          <div data-sample-controls="">
            <SampleControl
              label="Bench sample"
              value={sample}
              onChange={(next) => onSample(next === "l10" ? "l10" : "season")}
              seasonLabel={seasonLabel}
              scope="bench"
              samples={BENCH_SAMPLES}
            />
          </div>
        }
      >
        {depth ? (
          <SampleViews scope="bench" samples={BENCH_SAMPLES}>
            {(window) => (
              <div className="@container">
                <div className="grid items-start gap-4 @3xl:grid-cols-2">
                  <BenchClub team={game.away.team} depth={depth.away[window]} color={colors.away} sampleLabel={labels.get(window) ?? window} />
                  <BenchClub team={game.home.team} depth={depth.home[window]} color={colors.home} sampleLabel={labels.get(window) ?? window} />
                </div>
              </div>
            )}
          </SampleViews>
        ) : (
          <p className={`${nested} p-5 text-body text-fg-muted`}>The bench appears once both clubs have played this season.</p>
        )}
      </MatchupSection>
    </div>
  );
}
