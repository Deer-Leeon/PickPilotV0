"use client";

import type { MatchupSample } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import type { LineupStanding } from "@/lib/research/expectedLineup";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import type { MockupLineupClub, MockupLineups } from "@/lib/research/studio/mockupLineups";
import { LineupStatus } from "../../shared/lineups/LineupStatus";
import { StarterList } from "../../shared/lineups/StarterList";
import { SampleControl } from "../../shared/SampleControl";
import { SampleViews } from "../../shared/SampleViews";

/**
 * Both clubs' starters, each with his points, rebounds and assists. Every sample
 * is drawn, so the switch works before the page's scripts attach.
 */
export function LineupsMock({
  row,
  playerId,
  sample,
  seasonLabel,
  onSample,
}: {
  row: MockupLineups | undefined;
  playerId: string;
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
}) {
  if (!row?.away || !row.home || !row.gameDate || !row.status) {
    return <p className="mt-5 text-body text-fg-muted">No saved game for this club.</p>;
  }
  const { away, home, status } = row;
  return (
    <div data-sample-root="lineups" className="mt-5">
      <div data-sample-controls="">
        <SampleControl label="Lineups sample" value={sample} onChange={onSample} seasonLabel={seasonLabel} scope="lineups" />
      </div>
      <SampleViews scope="lineups" samples={MATCHUP_SAMPLES} className="mt-4">
        {(window) => (
          <div className="@container">
            <div className="grid items-start gap-4 @3xl:grid-cols-2">
              <ClubLineup club={away} sample={window} playerId={playerId} status={status} />
              <ClubLineup club={home} sample={window} playerId={playerId} status={status} />
            </div>
          </div>
        )}
      </SampleViews>
      <p className="mt-4 text-caption text-fg-faint">
        {away.team.abbr} @ {home.team.abbr} · {formatWeekdayDate(row.gameDate)}
      </p>
    </div>
  );
}

function ClubLineup({
  club,
  sample,
  playerId,
  status,
}: {
  club: MockupLineupClub;
  sample: MatchupSample;
  playerId: string;
  status: LineupStanding;
}) {
  return (
    <StarterList
      team={club.team}
      starters={club.starters.map((entry) => ({ player: entry.player, line: entry.samples[sample] }))}
      playerId={playerId}
      empty={`${club.team.abbr} has not listed its starters.`}
      aside={club.starters.length > 0 ? <LineupStatus status={status} /> : null}
    />
  );
}
