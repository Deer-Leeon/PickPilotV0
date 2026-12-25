import { formatAverage, formatSigned } from "@/lib/format";
import { COLLEGE_STATS, type CollegeClubFigures, type CollegeFigure, type CollegeStatKey } from "@/lib/research/studio/collegeLineups";
import { sectionTitle } from "../shared/styles";

function shown(figure: CollegeFigure, key: CollegeStatKey): string {
  if (figure.value === null) return figure.games === 0 ? "Not saved" : "Not enough games";
  return key === "margin" ? formatSigned(figure.value) : formatAverage(figure.value);
}

/** Counted per-game figures from this club's saved boxes. A blank figure is never 0. */
export function TeamFigures({ figures }: { figures: CollegeClubFigures }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className={sectionTitle}>Efficiency</h2>
      <ul className="flex flex-col gap-2">
        {COLLEGE_STATS.map((stat) => {
          const figure = figures[stat.key];
          const blank = figure.value === null;
          return (
            <li key={stat.key} className="flex items-baseline justify-between gap-3 rounded-lg bg-raised px-3 py-2 text-body">
              <span className="text-fg-muted">{stat.label}</span>
              <span className={blank ? "text-fg-muted" : "font-semibold tabular-nums text-fg"}>{shown(figure, stat.key)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
