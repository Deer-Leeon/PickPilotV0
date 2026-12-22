import type { TeamStatKey, TeamWindowProfile } from "@/data/types";
import { rankBar } from "@/lib/research/studio/scoringEdge";
import { LINE_STATS } from "@/lib/research/studio/teamLines";
import { RankHeader, RankRow } from "./RankRow";

const BARS: readonly { label: string; key: TeamStatKey; percent: boolean }[] = [
  ...LINE_STATS,
  { label: "Pace", key: "pace", percent: false },
];

/** Both clubs' offense side by side, with a bar toward the better league rank. */
export function TeamRanks({
  awayAbbr,
  homeAbbr,
  away,
  home,
  awayColor,
  homeColor,
}: {
  awayAbbr: string;
  homeAbbr: string;
  away: TeamWindowProfile;
  home: TeamWindowProfile;
  awayColor: string;
  homeColor: string;
}) {
  return (
    <div>
      <RankHeader left={awayAbbr} right={homeAbbr} />
      <div className="space-y-3">
        {BARS.map((bar) => {
          const left = away.offense[bar.key];
          const right = home.offense[bar.key];
          if (left.value === 0 && right.value === 0) return null;
          const edge = rankBar(left.rank, right.rank);
          return (
            <RankRow
              key={bar.key}
              label={bar.label}
              percent={bar.percent}
              left={left}
              right={right}
              edge={edge ? { side: edge.side === "away" ? "left" : "right", width: edge.width } : null}
              leftColor={awayColor}
              rightColor={homeColor}
            />
          );
        })}
      </div>
    </div>
  );
}
