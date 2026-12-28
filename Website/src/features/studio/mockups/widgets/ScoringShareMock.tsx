import type { ReactNode } from "react";
import { formatWeekdayDate } from "@/lib/format";
import type { MockupCastPlayer, MockupMate } from "@/lib/research/studio/mockupCast";
import type { MockupUsage, MockupUsageClub } from "@/lib/research/studio/mockupUsage";
import { DIST_STATS, type DistStat } from "@/lib/research/studio/collegeDist";
import { NAMED_SHARES, shareBreakdown } from "@/lib/research/studio/scoringShare";
import { ShareFigure } from "../../shared/share/ShareFigure";

export { DIST_OPTIONS, DIST_STATS, type DistStat } from "@/lib/research/studio/collegeDist";

const STAT_HEAD: Record<DistStat, string> = { pts: "PTS", reb: "REB", ast: "AST", fg3: "3PM", fga: "FGA" };

/**
 * His club's season distribution, one pre-drawn view per counting stat. With
 * `usage` (College) both clubs in his next game sit side by side.
 */
export function ScoringShareMock({
  player,
  seasonLabel,
  usage,
  matchup = false,
}: {
  player: MockupCastPlayer;
  seasonLabel: string;
  usage?: MockupUsage;
  matchup?: boolean;
}) {
  return (
    <>
      {DIST_STATS.map((stat) => (
        <div key={stat} data-sample-for="dist" data-sample-view={stat} className={matchup ? undefined : "mt-5"}>
          {usage ? (
            <BothClubs usage={usage} stat={stat} selectedId={player.id} seasonLabel={seasonLabel} matchup={matchup} />
          ) : (
            <StatShare mates={player.mates} abbr={player.teamAbbr} teamName={player.teamName} stat={stat} selectedId={player.id} caption={seasonLabel} />
          )}
        </div>
      ))}
    </>
  );
}

function BothClubs({
  usage,
  stat,
  selectedId,
  seasonLabel,
  matchup,
}: {
  usage: MockupUsage;
  stat: DistStat;
  selectedId: string;
  seasonLabel: string;
  matchup: boolean;
}) {
  if (!usage.away || !usage.home || !usage.gameDate) return <Empty>No saved game for this club.</Empty>;
  const club = (row: MockupUsageClub) => (
    <div className="@container min-w-0">
      {row.saved === false ? (
        <Empty>{row.team.abbr} has no saved box scores.</Empty>
      ) : row.games === 0 ? (
        <Empty>{row.team.abbr} has no games in this sample.</Empty>
      ) : (
        <StatShare
          mates={row.mates}
          abbr={row.team.abbr}
          teamName={row.team.fullName}
          rank={row.rank}
          stat={stat}
          selectedId={selectedId}
          caption={`${seasonLabel} · ${row.games} ${row.games === 1 ? "game" : "games"}`}
        />
      )}
    </div>
  );
  return (
    <div className="@container">
      <div className="grid items-start gap-8 @3xl:grid-cols-2">
        {club(usage.away)}
        {club(usage.home)}
      </div>
      {matchup ? null : (
        <p className="mt-4 text-caption text-fg-faint">
          {usage.away.team.abbr} @ {usage.home.team.abbr} · {formatWeekdayDate(usage.gameDate)}
        </p>
      )}
    </div>
  );
}

function StatShare({
  mates,
  abbr,
  teamName,
  rank,
  stat,
  selectedId,
  caption,
}: {
  mates: readonly MockupMate[];
  abbr: string;
  teamName: string;
  rank?: number | null;
  stat: DistStat;
  selectedId: string;
  caption: string;
}) {
  if (mates.length === 0) return <Empty>{abbr} has no games in this sample.</Empty>;
  if (stat === "fg3" && mates.every((mate) => mate.fg3m === null)) return <Empty>Threes were not in the saved box scores.</Empty>;
  if (stat === "fga" && mates.every((mate) => mate.fga === null)) return <Empty>Shot attempts were not in the saved box scores.</Empty>;
  const people = counted(mates, stat);
  const rows = shareBreakdown(people, NAMED_SHARES, selectedId);
  if (rows.length === 0) return <Empty>{abbr} has no games in this sample.</Empty>;
  const spots = new Map(people.map((mate) => [mate.id, mate.spot]));
  return (
    <ShareFigure
      rows={rows}
      statLabel={STAT_HEAD[stat]}
      selectedId={selectedId}
      tag={(id) => spots.get(id) ?? null}
      caption={
        <>
          <p className="mt-4 text-caption text-fg-subtle">
            {rank != null ? `${rank} ` : null}
            {teamName} distribution
          </p>
          <p className="text-caption text-fg-faint">{caption}</p>
        </>
      }
    />
  );
}

function counted(mates: readonly MockupMate[], stat: DistStat): { id: string; name: string; spot: MockupMate["spot"]; points: number }[] {
  return mates.flatMap((mate) => {
    const points = stat === "fg3" ? mate.fg3m : mate[stat];
    if (points === null || points <= 0) return [];
    return [{ id: mate.id, name: mate.name, spot: mate.spot, points }];
  });
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-body text-fg-muted">{children}</p>;
}
