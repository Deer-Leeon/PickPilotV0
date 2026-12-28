import type { MatchupSample } from "@/data/types";
import { formatAverage, formatOrdinal, formatShortDate, formatSigned } from "@/lib/format";
import {
  compareRows,
  compareSummary,
  type CollegeClubFigures,
  type CollegeClubRanks,
  type CollegeFigure,
  type CollegeLineupClub,
  type CollegeStatKey,
} from "@/lib/research/studio/collegeLineups";
import { CompareRow, RankHeader } from "../../../shared/comparison/RankRow";
import { fieldLabel } from "../../../shared/styles";
import { pairAccents } from "../../../shared/teamAccent";

/** A figure, or why there is none. Never a 0 for a blank. A rank sits in front as `8th (90.2)`. */
function shown(figure: CollegeFigure, key: CollegeStatKey, rank: number | null | undefined) {
  if (figure.value === null) {
    return <span className="text-caption whitespace-normal text-fg-muted">{figure.games === 0 ? "Not saved" : "Not enough games"}</span>;
  }
  const value = key === "margin" ? formatSigned(figure.value) : formatAverage(figure.value);
  const ordinal = rank != null ? formatOrdinal(rank) : null;
  if (!ordinal) return value;
  return <span className="whitespace-normal">{`${ordinal} (${value})`}</span>;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** "11 finals, 11 box scores": the games under one club's figures. */
function counts(figures: CollegeClubFigures): string {
  const boxes = Math.max(figures.reb.games, figures.ast.games, figures.fg3m.games);
  return `${plural(figures.pts.games, "final")}, ${boxes === 0 ? "no box scores" : plural(boxes, "box score")}`;
}

function sampleName(sample: MatchupSample, seasonLabel: string): string {
  if (sample === "h2h") return "H2H";
  if (sample === "season" || sample === "prior") return seasonLabel;
  return sample.toUpperCase();
}

/** Both clubs per game before the final, with a bar toward the better club on each row. */
export function CollegeCompare({
  away,
  home,
  side,
  gameDate,
  awayFigures,
  homeFigures,
  awayRanks,
  homeRanks,
  sample,
  seasonLabel,
}: {
  away: CollegeLineupClub;
  home: CollegeLineupClub;
  /** His club, which keeps its own colour when the two are alike. */
  side: "away" | "home";
  gameDate: string;
  /** Sample figures. Season `club.figures` when omitted, as the gallery does. */
  awayFigures?: CollegeClubFigures;
  homeFigures?: CollegeClubFigures;
  /** National ranks for this sample. Omitted on the gallery and on H2H. */
  awayRanks?: CollegeClubRanks;
  homeRanks?: CollegeClubRanks;
  sample?: MatchupSample;
  seasonLabel?: string;
}) {
  const colors = pairAccents(away.team, home.team, side);
  const left = awayFigures ?? away.figures;
  const right = homeFigures ?? home.figures;
  const rows = compareRows(left, right);
  const ranked = sample !== "h2h";
  const summary = compareSummary(away.team.abbr, home.team.abbr, rows);
  const heading =
    sample && seasonLabel ? `Per game, ${sampleName(sample, seasonLabel)}, before this final` : "Per game, before this final";
  return (
    <section className="@container min-w-0">
      <p className={`mb-3 ${fieldLabel}`}>{heading}</p>
      <RankHeader left={away.team.abbr} right={home.team.abbr} />
      <div className="space-y-3">
        {rows.map((row) => (
          <CompareRow
            key={row.key}
            label={row.label}
            left={shown(row.away, row.key, ranked ? awayRanks?.[row.key] : null)}
            right={shown(row.home, row.key, ranked ? homeRanks?.[row.key] : null)}
            edge={row.edge ? { side: row.edge.side === "away" ? "left" : "right", width: row.edge.width } : null}
            leftColor={colors.away}
            rightColor={colors.home}
          />
        ))}
      </div>
      <p className="mt-4 text-center text-body text-fg-soft">{summary ?? "No matching figures."}</p>
      <p className="mt-3 text-caption text-fg-muted">
        Before {formatShortDate(gameDate)}. {away.team.abbr}: {counts(left)}. {home.team.abbr}: {counts(right)}.
      </p>
    </section>
  );
}
