"use client";

import type { Game, InjuryReportEntry } from "@/data/types";
import { linePath } from "@/lib/research/linePath";
import type { MockupLastFiveClub } from "@/lib/research/studio/mockupLastFive";
import type { OddsLastEightDay } from "@/lib/research/studio/oddsLastEightDays";
import { standingNote, type MockupStandingClub } from "@/lib/research/studio/mockupStandings";
import type { WinPredictor } from "@/lib/research/studio/mockupWin";
import type { MockupRestClub } from "@/lib/research/studio/teamRest";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { restEdgeSentence } from "@/lib/research/studio/teamRest";
import { RestMeter } from "../shared/health/RestPair";
import { StudioSlateGrid } from "../shared/StudioSlateGrid";
import { fieldLabel, nested } from "../shared/styles";
import { OddsClubForm } from "./OddsClubForm";
import { OddsDesktopSplit } from "./OddsDesktopSplit";
import { WinHealthPair } from "./WinHealthPair";

/** The matchup odds: prices, then the win chance and both clubs' rest, and last five, each in its own block. */
export function StudioMainLinesCard({
  league,
  game,
  awayInjuries,
  homeInjuries,
  lastFive,
  lastEightDays,
  standings,
  win,
  rest,
}: {
  league: string;
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
  lastFive: { away: MockupLastFiveClub; home: MockupLastFiveClub };
  lastEightDays: { away: readonly OddsLastEightDay[]; home: readonly OddsLastEightDay[] };
  standings: { away: MockupStandingClub; home: MockupStandingClub };
  /** The vig-free reading, worked out once by the section. */
  win: WinPredictor | null;
  rest: { away: MockupRestClub; home: MockupRestClub };
}) {
  const edge = restEdgeSentence(rest.away, rest.home);
  return (
    <div className="@container">
      <div className="flex flex-col gap-3 @3xl:hidden">
        <section className={`${nested} overflow-hidden`}>
          <StudioSlateGrid
            league={league}
            game={game}
            awayInjuries={awayInjuries}
            homeInjuries={homeInjuries}
            labels
            layout="card"
            notes={{ away: standingNote(standings.away), home: standingNote(standings.home) }}
            path={linePath(game)}
          />
        </section>
        <section className={`${nested} p-5`}>
          <div className="@container">
            <h3 className={fieldLabel}>Win predictor</h3>
            {win ? (
              <>
                <div className="mt-3">
                  <WinHealthPair reading={win} rest={[rest.away, rest.home]} neutral={game.neutral === true} />
                </div>
                {edge ? <p className="mt-3 text-body font-medium text-fg">{edge}</p> : null}
              </>
            ) : (
              <>
                <p className="mt-2 text-body text-fg-muted">No line was saved.</p>
                <div {...flashKey(standOutTargets.rest)}>
                  <h3 className={`${fieldLabel} mt-4`}>Rest</h3>
                  <div className="mt-2 grid gap-3 @2xl:grid-cols-2">
                    <RestMeter club={rest.away} />
                    <RestMeter club={rest.home} />
                  </div>
                </div>
                <p className="mt-2 text-caption text-fg-subtle">A filled day is a game.</p>
                {edge ? <p className="mt-1 text-body font-medium text-fg">{edge}</p> : null}
              </>
            )}
          </div>
        </section>
        <section className={`${nested} p-5`}>
          <h3 className={fieldLabel}>Recent form</h3>
          <div className="@container mt-1 grid gap-3 @2xl:grid-cols-2">
            <OddsClubForm rest={rest.away} days={lastEightDays.away} games={lastFive.away.games} named />
            <OddsClubForm rest={rest.home} days={lastEightDays.home} games={lastFive.home.games} named />
          </div>
        </section>
      </div>
      <div className="hidden @3xl:block">
        <OddsDesktopSplit
          league={league}
          game={game}
          awayInjuries={awayInjuries}
          homeInjuries={homeInjuries}
          lastFive={lastFive}
          lastEightDays={lastEightDays}
          standings={standings}
          win={win}
          rest={rest}
        />
      </div>
    </div>
  );
}
