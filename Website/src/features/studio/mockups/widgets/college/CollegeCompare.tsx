import { formatAverage, formatShortDate, formatSigned } from "@/lib/format";
import {
  compareRows,
  compareSummary,
  type CollegeClubFigures,
  type CollegeFigure,
  type CollegeLineupClub,
  type CollegeStatKey,
} from "@/lib/research/studio/collegeLineups";
import { CompareRow, RankHeader } from "../../../shared/comparison/RankRow";
import { fieldLabel } from "../../../shared/styles";
import { pairAccents } from "../../../shared/teamAccent";

/** A figure, or why there is none. Never a 0 for a blank. */
function shown(figure: CollegeFigure, key: CollegeStatKey) {
  if (figure.value === null) {
    return <span className="text-caption whitespace-normal text-fg-muted">{figure.games === 0 ? "Not saved" : "Not enough games"}</span>;
  }
  return key === "margin" ? formatSigned(figure.value) : formatAverage(figure.value);
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** "11 finals, 11 box scores": the games under one club's figures. */
function counts(figures: CollegeClubFigures): string {
  const boxes = Math.max(figures.reb.games, figures.ast.games, figures.fg3m.games);
  return `${plural(figures.pts.games, "final")}, ${boxes === 0 ? "no box scores" : plural(boxes, "box score")}`;
}

/** Both clubs per game before the final, with a bar toward the better club on each row. */
export function CollegeCompare({
  away,
  home,
  side,
  gameDate,
}: {
  away: CollegeLineupClub;
  home: CollegeLineupClub;
  /** His club, which keeps its own colour when the two are alike. */
  side: "away" | "home";
  gameDate: string;
}) {
  const colors = pairAccents(away.team, home.team, side);
  const rows = compareRows(away.figures, home.figures);
  const summary = compareSummary(away.team.abbr, home.team.abbr, rows);
  return (
    <section className="@container min-w-0">
      <p className={`mb-3 ${fieldLabel}`}>Per game, before this final</p>
      <RankHeader left={away.team.abbr} right={home.team.abbr} />
      <div className="space-y-3">
        {rows.map((row) => (
          <CompareRow
            key={row.key}
            label={row.label}
            left={shown(row.away, row.key)}
            right={shown(row.home, row.key)}
            edge={row.edge ? { side: row.edge.side === "away" ? "left" : "right", width: row.edge.width } : null}
            leftColor={colors.away}
            rightColor={colors.home}
          />
        ))}
      </div>
      <p className="mt-4 text-center text-body text-fg-soft">{summary ?? "No matching figures."}</p>
      <p className="mt-3 text-caption text-fg-muted">
        Before {formatShortDate(gameDate)}. {away.team.abbr}: {counts(away.figures)}. {home.team.abbr}: {counts(home.figures)}.
      </p>
    </section>
  );
}
