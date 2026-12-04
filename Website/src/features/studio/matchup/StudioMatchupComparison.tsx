"use client";

import type { Game, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { card, sectionTitle } from "../shared/styles";
import { teamAccent } from "../shared/teamAccent";
import { MatchupSection } from "./MatchupSection";
import { StudioScoringStrip } from "./StudioScoringStrip";
import { SchemeCard } from "./StudioSignals";
import { StudioTeamEfficiency } from "./StudioTeamEfficiency";
import type { StudioMatchupBundle } from "./studioDuel";

/** The deepest read: team efficiency, the widest scheme edges and the scoring matchup, all on the page's sample. */
export function StudioMatchupComparison({
  league,
  game,
  bundle,
  date,
  sample,
}: {
  league: string;
  game: Game;
  bundle: StudioMatchupBundle;
  date?: string;
  sample: StatWindow;
}) {
  const awayColor = teamAccent(game.away.team);
  const homeColor = teamAccent(game.home.team);
  const { awayTeam, homeTeam } = bundle;
  return (
    <MatchupSection section="comparison">
      {awayTeam && homeTeam ? (
        <div className="@container flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 @5xl:grid-cols-2">
            <section className={cn(card, "p-5")}>
              <h3 className={sectionTitle}>Team efficiency</h3>
              <StudioTeamEfficiency game={game} awayTeam={awayTeam} homeTeam={homeTeam} sample={sample} awayColor={awayColor} homeColor={homeColor} />
            </section>
            <SchemeCard
              league={league}
              date={date}
              away={awayTeam.profile[sample]}
              home={homeTeam.profile[sample]}
              awayAbbr={game.away.team.abbr}
              homeAbbr={game.home.team.abbr}
              awayColor={awayColor}
              homeColor={homeColor}
            />
          </div>
          <StudioScoringStrip game={game} awayTeam={awayTeam} homeTeam={homeTeam} sample={sample} spread={bundle.spread} />
        </div>
      ) : (
        <p className={cn(card, "px-5 py-4 text-body text-fg-muted")}>The comparison appears once both teams have games on record.</p>
      )}
    </MatchupSection>
  );
}
