"use client";

import type { ComparisonWindow } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import type { MockupComparison } from "@/lib/research/studio/mockupComparison";
import type { ComparisonView } from "@/lib/research/studio/teamLines";
import { TeamComparison } from "../../shared/comparison/TeamComparison";
import { pairAccents } from "../../shared/teamAccent";

/** Team comparison's switches, read from and written to the gallery's address. */
export interface ComparisonState {
  view: ComparisonView;
  attack: "away" | "home";
  window: ComparisonWindow;
  onView: (view: ComparisonView) => void;
  onAttack: (side: "away" | "home") => void;
  onWindow: (window: ComparisonWindow) => void;
}

/** Both clubs' saved team profiles as the radar with ranks, or one offense against the other defense. */
export function ComparisonMock({ row, state, seasonLabel }: { row: MockupComparison | undefined; state: ComparisonState; seasonLabel: string }) {
  if (!row?.away || !row.home || !row.gameDate) {
    return <p className="mt-5 text-body text-fg-muted">No saved team figures for this game.</p>;
  }
  const colors = pairAccents(row.away.team, row.home.team, row.side ?? "away");
  return (
    <div className="mt-5">
      <TeamComparison
        titled={false}
        away={{ abbr: row.away.team.abbr, profile: row.away.profile, color: colors.away }}
        home={{ abbr: row.home.team.abbr, profile: row.home.profile, color: colors.home }}
        seasonLabel={seasonLabel}
        {...state}
      />
      <p className="mt-4 text-caption text-fg-faint">
        {row.away.team.abbr} @ {row.home.team.abbr} · {formatWeekdayDate(row.gameDate)}
      </p>
    </div>
  );
}
