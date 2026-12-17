import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { GameTeam, MatchupSample } from "@/data/types";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { scoringShare } from "@/lib/research/studio/scoringShare";
import { nested } from "../shared/styles";
import { MatchupSampleControl } from "./MatchupSampleControl";
import { SampleViews } from "./SampleViews";
import { MatchupSection } from "./MatchupSection";
import { teamAccent } from "../shared/teamAccent";
import type { StudioDuelist } from "./studioDuel";

/** Both teams' scoring, each player a bar for his share of his team's points. */
export function StudioShareBars({
  gameAway,
  gameHome,
  away,
  home,
  sample,
  seasonLabel,
  onSample,
}: {
  gameAway: GameTeam;
  gameHome: GameTeam;
  away: readonly StudioDuelist[];
  home: readonly StudioDuelist[];
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
}) {
  return (
    <div data-sample-root="share">
      <MatchupSection
        section="share"
        filters={
          <div data-sample-controls="">
            <MatchupSampleControl label="Scoring share sample" value={sample} onChange={onSample} seasonLabel={seasonLabel} scope="share" />
          </div>
        }
      >
        <SampleViews scope="share" samples={MATCHUP_SAMPLES}>
          {(window) => (
            <div className="grid items-start gap-4 @3xl:grid-cols-2">
              <TeamShare team={gameAway} players={away} sample={window} />
              <TeamShare team={gameHome} players={home} sample={window} />
            </div>
          )}
        </SampleViews>
      </MatchupSection>
    </div>
  );
}

function TeamShare({ team, players, sample }: { team: GameTeam; players: readonly StudioDuelist[]; sample: MatchupSample }) {
  const faces = new Map(players.map((entry) => [entry.player.player.id, entry.player.player.headshotKey]));
  const played = players.flatMap((entry) => {
    const points = entry.player.samples[sample].averages?.pts;
    return points === undefined ? [] : [{ id: entry.player.player.id, name: entry.player.player.name, points }];
  });
  if (played.length === 0) {
    return <p className={`${nested} p-5 text-body text-fg-muted`}>{team.team.abbr} has no games in this sample.</p>;
  }
  const rows = scoringShare(played);
  const color = teamAccent(team.team);
  if (rows.length === 0) {
    return <p className={`${nested} p-5 text-body text-fg-muted`}>{team.team.abbr} has no points in this sample.</p>;
  }
  return (
    <section className={`${nested} @container p-5`}>
      <h4 className="text-label font-semibold text-fg">{team.team.abbr}</h4>
      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <li
            key={row.id ?? "rest"}
            className="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-3 gap-y-1.5 @xs:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_2.5rem] @xs:gap-y-3"
          >
            <span className="flex min-w-0 items-center gap-2">
              {row.id ? <PlayerAvatar name={row.name} headshotKey={faces.get(row.id) ?? null} className="size-6!" /> : <span className="size-6 shrink-0" />}
              <span data-fit="name" className="min-w-0 text-label text-balance text-fg">
                {row.name}
              </span>
            </span>
            <span className="col-span-2 row-start-2 h-2 overflow-hidden rounded-full bg-inset @xs:col-span-1 @xs:row-start-auto">
              <span
                className="block h-full rounded-full bg-fg-faint"
                style={row.id ? { width: `${row.share}%`, background: color } : { width: `${row.share}%` }}
              />
            </span>
            <span className="text-right text-label font-semibold text-fg tabular-nums">{row.share}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
