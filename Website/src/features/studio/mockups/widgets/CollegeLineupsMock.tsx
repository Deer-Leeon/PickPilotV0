"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { MatchupSample } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import { COLLEGE_LINEUP_SAMPLES } from "@/lib/research/matchupSamples";
import type { CollegeLineupClub, MockupCbbLineups } from "@/lib/research/studio/collegeLineups";
import { LineupStatus } from "../../shared/lineups/LineupStatus";
import { StarterList } from "../../shared/lineups/StarterList";
import { SampleControl } from "../../shared/SampleControl";
import { SampleViews } from "../../shared/SampleViews";
import { CollegeCompare } from "./college/CollegeCompare";

/** Which club's five is on screen, kept in the gallery's address. */
export interface FiveState {
  /** True when the five shown is the club he is not on. */
  other: boolean;
  onOther: (other: boolean) => void;
}

/**
 * The latest final: one club's starting five with sample averages from the games
 * before it, beside both clubs' per-game figures from those same games. The five
 * switch opens on his club. Every sample is drawn, so the sample switch works
 * before the page's scripts attach. The comparison does not follow that switch.
 */
export function CollegeLineupsMock({
  row,
  playerId,
  state,
  sample,
  seasonLabel,
  onSample,
}: {
  row: MockupCbbLineups | undefined;
  playerId: string;
  state: FiveState;
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
}) {
  if (!row?.away || !row.home || !row.side || !row.gameDate) {
    return <p className="mt-5 text-body text-fg-muted">No saved final for this club.</p>;
  }
  const away = row.away;
  const home = row.home;
  const side = row.side;
  const gameDate = row.gameDate;
  const shown = state.other ? (side === "away" ? "home" : "away") : side;
  const club = shown === "away" ? away : home;
  const window = sample === "prior" ? "season" : sample;
  return (
    <div data-sample-root="lineups" className="@container mt-5">
      <div data-sample-controls="">
        <SampleControl
          label="Lineups sample"
          value={window}
          onChange={onSample}
          seasonLabel={seasonLabel}
          scope="lineups"
          samples={COLLEGE_LINEUP_SAMPLES}
        />
      </div>
      <div className="mt-4 grid items-start gap-6 @3xl:grid-cols-2">
        <SampleViews scope="lineups" samples={COLLEGE_LINEUP_SAMPLES}>
          {(view) => (
            <ClubFive club={club} away={away} home={home} shown={shown} mine={side} playerId={playerId} sample={view} onOther={state.onOther} />
          )}
        </SampleViews>
        <CollegeCompare away={away} home={home} side={side} gameDate={gameDate} />
      </div>
      <p className="mt-4 text-caption text-fg-faint">
        {away.team.abbr} @ {home.team.abbr} · {formatWeekdayDate(gameDate)}
      </p>
    </div>
  );
}

function ClubFive({
  club,
  away,
  home,
  shown,
  mine,
  playerId,
  sample,
  onOther,
}: {
  club: CollegeLineupClub;
  away: CollegeLineupClub;
  home: CollegeLineupClub;
  shown: "away" | "home";
  mine: "away" | "home";
  playerId: string;
  sample: MatchupSample;
  onOther: (other: boolean) => void;
}) {
  return (
    <StarterList
      team={club.team}
      starters={club.starters.map((entry) => ({ player: entry.player, line: entry.samples[sample] }))}
      playerId={playerId}
      empty="Starters were not saved for this game."
      aside={
        <>
          {club.starters.length > 0 ? <LineupStatus status="confirmed" /> : null}
          <SegmentedControl
            label="Starting five club"
            options={[
              { value: "away", label: away.team.abbr },
              { value: "home", label: home.team.abbr },
            ]}
            value={shown}
            onChange={(side) => onOther(side !== mine)}
            size="sm"
            className="ml-auto"
          />
        </>
      }
    />
  );
}
