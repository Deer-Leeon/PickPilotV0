"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { MatchupSample } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import { COLLEGE_LINEUP_SAMPLES } from "@/lib/research/matchupSamples";
import type { CollegeClubFigures, CollegeClubRanks, CollegeLineupClub, MockupCbbLineups } from "@/lib/research/studio/collegeLineups";
import { CollegeCompare } from "../mockups/widgets/college/CollegeCompare";
import { LineupStatus } from "../shared/lineups/LineupStatus";
import { StarterList } from "../shared/lineups/StarterList";
import { SampleControl } from "../shared/SampleControl";
import { SampleViews } from "../shared/SampleViews";
import { CollegePairedFives, collegeStarterSource } from "./CollegePairedFives";

function sampleFigures(club: CollegeLineupClub, sample: MatchupSample): CollegeClubFigures {
  return club.figureSamples?.[sample] ?? club.figures;
}

function sampleRanks(club: CollegeLineupClub, sample: MatchupSample): CollegeClubRanks | undefined {
  return club.rankSamples?.[sample];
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
  away?: CollegeLineupClub;
  home?: CollegeLineupClub;
  shown: "away" | "home";
  mine?: "away" | "home";
  playerId: string;
  sample: MatchupSample;
  onOther?: (other: boolean) => void;
}) {
  const source = collegeStarterSource(club.startersFrom);
  return (
    <StarterList
      team={club.team}
      starters={club.starters.map((entry) => ({ player: entry.player, line: entry.samples[sample] }))}
      playerId={playerId}
      empty="Starters were not saved for this game."
      aside={
        <>
          {club.starters.length > 0 ? <LineupStatus status="confirmed" /> : null}
          {source ? <span className="text-caption text-fg-muted">{source}</span> : null}
          {away && home && mine && onOther ? (
            <SegmentedControl
              label="Starting five club"
              options={[
                { value: "away", label: away.team.abbr },
                { value: "home", label: home.team.abbr },
              ]}
              value={shown}
              onChange={(next) => onOther(next !== mine)}
              size="sm"
              className="ml-auto"
            />
          ) : null}
        </>
      }
    />
  );
}

/**
 * College Matchup Lineups: both fives on a wide card, paired by G / F / C,
 * and one five with the club switch on a narrow card. The comparison follows
 * the same sample, with a national rank beside each non-blank figure, and
 * stays beside the pair only when the card is wide enough for both.
 */
export function StudioCollegeLineups({
  row,
  playerId,
  other,
  onOther,
  sample,
  seasonLabel,
  onSample,
}: {
  row: MockupCbbLineups | undefined;
  playerId: string;
  other: boolean;
  onOther: (other: boolean) => void;
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
}) {
  if (!row?.gameDate || (!row.away && !row.home)) {
    return <p className="mt-5 text-body text-fg-muted">No saved final for this club.</p>;
  }
  const away = row.away;
  const home = row.home;
  const side = row.side ?? (away ? "away" : "home");
  const gameDate = row.gameDate;
  const shown = away && home ? (other ? (side === "away" ? "home" : "away") : side) : away ? "away" : "home";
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
      {away && home ? (
        <SampleViews scope="lineups" samples={COLLEGE_LINEUP_SAMPLES}>
          {(view) => (
            <div className="mt-4 grid items-start gap-6 @5xl:grid-cols-2">
              <div>
                <div className="hidden @[30rem]:block">
                  <CollegePairedFives away={away} home={home} sample={view} playerId={playerId} />
                </div>
                <div className="@[30rem]:hidden">
                  {club ? (
                    <ClubFive
                      club={club}
                      away={away}
                      home={home}
                      shown={shown}
                      mine={side}
                      playerId={playerId}
                      sample={view}
                      onOther={onOther}
                    />
                  ) : null}
                </div>
              </div>
              <CollegeCompare
                away={away}
                home={home}
                side={side}
                gameDate={gameDate}
                awayFigures={sampleFigures(away, view)}
                homeFigures={sampleFigures(home, view)}
                awayRanks={sampleRanks(away, view)}
                homeRanks={sampleRanks(home, view)}
                sample={view}
                seasonLabel={seasonLabel}
              />
            </div>
          )}
        </SampleViews>
      ) : (
        <div className="mt-4 grid items-start gap-6 @5xl:grid-cols-2">
          {club ? (
            <SampleViews scope="lineups" samples={COLLEGE_LINEUP_SAMPLES}>
              {(view) => <ClubFive club={club} shown={shown} playerId={playerId} sample={view} />}
            </SampleViews>
          ) : null}
          <p className="text-body text-fg-muted">No saved box for this club&apos;s latest final.</p>
        </div>
      )}
      <p className="mt-4 text-caption text-fg-faint">
        {away && home ? `${away.team.abbr} @ ${home.team.abbr} · ` : ""}
        {formatWeekdayDate(gameDate)}
      </p>
    </div>
  );
}
