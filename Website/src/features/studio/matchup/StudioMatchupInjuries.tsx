"use client";

import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { seasonOfDate } from "@/lib/season";
import { DataAge } from "../shared/DataAge";
import { InjuryReports } from "../shared/injuries/InjuryReports";
import { nested } from "../shared/styles";
import { MatchupSection } from "./MatchupSection";
import { injuryReportShown, rotationNames, type StudioMatchupBundle } from "./studioDuel";

/** Both injury reports, side by side, each absence with its averages and how the club's leading scorer does without him. */
export function StudioMatchupInjuries({ league, game, bundle, date }: { league: string; game: Game; bundle: StudioMatchupBundle; date?: string }) {
  const saved = injuryReportShown(game, bundle);
  return (
    <MatchupSection section="injuries" controls={<DataAge kind="injuries" games={[game]} />}>
      {saved ? (
        <div className={cn(nested, "@container p-5")}>
          <InjuryReports
            league={league}
            date={date}
            away={{ team: game.away.team, injuries: bundle.awayInjuries }}
            home={{ team: game.home.team, injuries: bundle.homeInjuries }}
            season={seasonOfDate(game.date)}
            players={rotationNames(bundle)}
          />
        </div>
      ) : (
        <p className={cn(nested, "px-5 py-4 text-body text-fg-muted")}>
          {game.status === "scheduled" ? "No injury report for this game." : "No injury report was saved for this game."}
        </p>
      )}
    </MatchupSection>
  );
}
