import { formatAverage, formatSigned } from "@/lib/format";
import type { CollegePlayerLogGame, CollegeRosterPlayer } from "@/lib/research/studio/collegePlayers";
import { collegePlayerAverages } from "@/lib/research/studio/collegePlayers";
import { formSwing, MIN_STAND_OUT_SAMPLE, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";
import { samplePhrase } from "./wording";

/**
 * The named player's last-five points against his season. A short sample, a
 * missing average, or a swing that is not far enough from the season stays out.
 */
export function collegePlayerStandOuts(player: CollegeRosterPlayer, log: readonly CollegePlayerLogGame[]): StandOut[] {
  const recent = collegePlayerAverages(log, "l5");
  const season = collegePlayerAverages(log, "season");
  if (recent.games < MIN_STAND_OUT_SAMPLE || season.games < MIN_STAND_OUT_SAMPLE) return [];
  const swing = formSwing(recent.pts, season.pts);
  if (!swing || recent.pts === null || season.pts === null) return [];
  return pickStandOuts([
    [
      {
        id: `form:${player.id}`,
        tone: swing.tone,
        subject: player.name,
        figure: formatSigned(swing.change),
        text: `${formatAverage(recent.pts)} PTS ${samplePhrase("l5", recent.games)} · ${formatAverage(season.pts)} ${samplePhrase("season")}`,
        href: null,
        targets: [standOutTargets.averages, standOutTargets.log, standOutTargets.hero],
      },
    ],
  ]);
}
