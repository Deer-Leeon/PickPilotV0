"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SideScroller } from "@/components/ui/SideScroller";
import type { ComparisonWindow, TeamProfile } from "@/data/types";
import { cn } from "@/lib/cn";
import { COMPARISON_WINDOWS } from "@/lib/research/matchup";
import { comparisonWindowOptions } from "@/lib/research/matchupSamples";
import { COMPARISON_VIEW_LABELS, COMPARISON_VIEWS, comparisonGap, type ComparisonView } from "@/lib/research/studio/teamLines";
import { SampleViews } from "../SampleViews";
import { groupTitle } from "../styles";
import { TeamLines } from "./TeamLines";
import { TeamRadar } from "./TeamRadar";
import { TeamRanks } from "./TeamRanks";

export interface ComparisonClub {
  abbr: string;
  profile: TeamProfile;
  /** The club's accent, already kept apart from the other club's. */
  color: string;
}

const VIEW_OPTIONS = COMPARISON_VIEWS.map((view) => ({ value: view, label: COMPARISON_VIEW_LABELS[view] }));

/**
 * Two clubs over one sample: the radar with the side-by-side ranks, or one
 * offense against the other defense. Every sample and both views are drawn,
 * so the switches work before the page's scripts attach. A sample either club
 * does not have says why in place of both views.
 */
export function TeamComparison({
  away,
  home,
  window,
  onWindow,
  seasonLabel,
  view,
  onView,
  attack,
  onAttack,
  titled = true,
  className,
}: {
  away: ComparisonClub;
  home: ComparisonClub;
  window: ComparisonWindow;
  onWindow: (window: ComparisonWindow) => void;
  /** This season, as the league writes it, such as '26-'27. */
  seasonLabel: string;
  view: ComparisonView;
  onView: (view: ComparisonView) => void;
  /** The club whose offense Lines puts first. */
  attack: "away" | "home";
  onAttack: (side: "away" | "home") => void;
  /** False where the card around it already names it. */
  titled?: boolean;
  className?: string;
}) {
  const [offense, defense] = attack === "away" ? [away, home] : [home, away];
  const options = comparisonWindowOptions(seasonLabel);
  const labels = new Map(options.map((option) => [option.value, option.label]));
  return (
    <section data-sample-root="team" className={cn("@container min-w-0", className)}>
      <div data-sample-root="compare">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {titled ? <h3 className={groupTitle}>Team comparison</h3> : null}
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            <div data-sample-controls="">
              <SegmentedControl label="Team comparison view" options={VIEW_OPTIONS} value={view} onChange={onView} font="sans" scope="compare" />
            </div>
            <div data-sample-controls="" className="min-w-0 max-w-full">
              <SideScroller className="min-w-0">
                <SegmentedControl label="Team comparison sample" options={options} value={window} onChange={onWindow} font="sans" scope="team" />
              </SideScroller>
            </div>
          </div>
        </div>
        <SampleViews scope="team" samples={COMPARISON_WINDOWS} first={window}>
          {(sample) => {
            const awayWindow = away.profile[sample];
            const homeWindow = home.profile[sample];
            const offenseWindow = offense.profile[sample];
            const defenseWindow = defense.profile[sample];
            if (!awayWindow || !homeWindow || !offenseWindow || !defenseWindow) {
              return <p className="text-body text-fg-muted">{comparisonGap(away, home, sample, labels.get(sample)!)}</p>;
            }
            return (
              <SampleViews scope="compare" samples={COMPARISON_VIEWS}>
                {(shown) =>
                  shown === "radar" ? (
                    <div className="grid grid-cols-1 items-start gap-6">
                      <TeamRadar
                        awayAbbr={away.abbr}
                        homeAbbr={home.abbr}
                        away={awayWindow.radar}
                        home={homeWindow.radar}
                        awayColor={away.color}
                        homeColor={home.color}
                      />
                      <TeamRanks awayAbbr={away.abbr} homeAbbr={home.abbr} away={awayWindow} home={homeWindow} awayColor={away.color} homeColor={home.color} />
                    </div>
                  ) : (
                    <TeamLines
                      offense={{ abbr: offense.abbr, profile: offenseWindow, color: offense.color }}
                      defense={{ abbr: defense.abbr, profile: defenseWindow, color: defense.color }}
                      onSwap={() => onAttack(attack === "away" ? "home" : "away")}
                    />
                  )
                }
              </SampleViews>
            );
          }}
        </SampleViews>
      </div>
    </section>
  );
}
