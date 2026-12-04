import { Card } from "@/components/ui/Card";
import type { Team, TeamWindowProfile } from "@/data/types";
import { cn } from "@/lib/cn";
import type { OffenseSide } from "./gameParams";
import { StatBars } from "./StatBars";

interface ComparisonBarsCardProps {
  away: Team;
  home: Team;
  awayProfile: TeamWindowProfile;
  homeProfile: TeamWindowProfile;
  offense: OffenseSide;
  onOffenseChange: (side: OffenseSide) => void;
}

/** One team's offense against the other's defense, stat by stat. A switch picks which team has the ball. */
export function ComparisonBarsCard({ away, home, awayProfile, homeProfile, offense, onOffenseChange }: ComparisonBarsCardProps) {
  const offenseOptions: { side: OffenseSide; label: string }[] = [
    { side: "away", label: `${away.abbr} Offense vs ${home.abbr} Defense` },
    { side: "home", label: `${home.abbr} Offense vs ${away.abbr} Defense` },
  ];

  return (
    <Card className="@container flex min-h-0 flex-col px-4 py-4 shadow-lg sm:px-5">
      <h2 className="mb-4 text-name font-bold tracking-tight text-fg">Offense vs defense</h2>
      <div
        role="radiogroup"
        aria-label="Matchup direction"
        className="mb-4 grid shrink-0 select-none grid-cols-2 gap-1.5 rounded-xl bg-inset p-1 text-label"
      >
        {offenseOptions.map((option) => {
          const active = option.side === offense;
          return (
            <button
              key={option.side}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onOffenseChange(option.side)}
              className={cn(
                "rounded-lg px-2 py-1.5 transition @sm:px-3",
                active ? "bg-highlight font-semibold text-highlight-fg" : "font-medium text-fg-muted hover:text-fg",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <StatBars away={awayProfile} home={homeProfile} direction={offense === "away" ? "awayOffense" : "homeOffense"} />
    </Card>
  );
}
