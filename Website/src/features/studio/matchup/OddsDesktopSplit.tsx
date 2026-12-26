"use client";

import { TeamWash } from "@/components/media/TeamWash";
import type { Game, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { linePath } from "@/lib/research/linePath";
import { formatWinPercent } from "@/lib/research/odds";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { MockupLastFiveClub } from "@/lib/research/studio/mockupLastFive";
import type { OddsLastEightDay } from "@/lib/research/studio/oddsLastEightDays";
import { standingNote, type MockupStandingClub } from "@/lib/research/studio/mockupStandings";
import type { WinPredictor } from "@/lib/research/studio/mockupWin";
import type { MockupRestClub } from "@/lib/research/studio/teamRest";
import { LinePathNote } from "../shared/LinePathMark";
import { nested } from "../shared/styles";
import { matchupAccents } from "../shared/teamAccent";
import { WinRing } from "../shared/WinRing";
import { OddsClubIdentity, OddsClubPrices } from "./OddsClubColumn";
import { OddsClubForm } from "./OddsClubForm";

/** Wide Odds card: each club's prices on its side, the win ring in a center cutout. */
export function OddsDesktopSplit({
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
  win: WinPredictor | null;
  rest: { away: MockupRestClub; home: MockupRestClub };
}) {
  const path = linePath(game);
  const colors = win ? matchupAccents(win.away.team, win.home.team) : null;
  const ring = win && colors;
  return (
    <section className={`${nested} relative overflow-hidden p-3`}>
      <div className="pointer-events-none absolute inset-0 grid grid-cols-2" aria-hidden="true">
        <div className="relative isolate overflow-hidden">
          <TeamWash color={game.away.team.color} column />
        </div>
        <div className="relative isolate overflow-hidden">
          <TeamWash color={game.home.team.color} column />
        </div>
      </div>
      <div className="relative z-10 px-2 pt-3">
        <div
          className={cn(
            "grid items-center gap-x-2",
            ring ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "grid-cols-2",
          )}
        >
          <div className="min-w-0 px-2">
            <OddsClubIdentity team={game.away} injuries={awayInjuries} note={standingNote(standings.away)} win={win?.away ?? null} side="away" />
          </div>
          {ring ? (
            <div className="flex items-center justify-center">
              <WinRing
                awayShare={win.away.share}
                homeShare={win.home.share}
                awayColor={colors.away}
                homeColor={colors.home}
                label={`${win.away.team.abbr} ${formatWinPercent(win.away.percent)}, ${win.home.team.abbr} ${formatWinPercent(win.home.percent)}`}
              />
            </div>
          ) : null}
          <div className="min-w-0 px-2">
            <OddsClubIdentity team={game.home} injuries={homeInjuries} note={standingNote(standings.home)} win={win?.home ?? null} side="home" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-3 pb-3">
          <div className="min-w-0 px-2">
            <OddsClubPrices league={league} game={game} path={path} side="away" />
            <div {...flashKey(standOutTargets.rest)}>
              <OddsClubForm rest={rest.away} days={lastEightDays.away} games={lastFive.away.games} />
            </div>
          </div>
          <div className="min-w-0 px-2">
            <OddsClubPrices league={league} game={game} path={path} side="home" />
            <OddsClubForm rest={rest.home} days={lastEightDays.home} games={lastFive.home.games} />
          </div>
        </div>
      </div>
      {path.note || !win ? (
        <div className="relative z-10 mt-3 flex flex-col gap-1 px-4">
          {game.markets ? <LinePathNote text={path.note} /> : null}
          {win ? null : (
            <p {...flashKey(standOutTargets.line(game.id))} className="text-body text-fg-muted">
              No line was saved.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
