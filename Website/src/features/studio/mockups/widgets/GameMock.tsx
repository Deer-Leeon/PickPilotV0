"use client";

import { formatWeekdayDate } from "@/lib/format";
import { biggestRun, clubLead, scoringSummary } from "@/lib/research/studio/liveSummary";
import {
  adjacentScoring,
  boxScore,
  gameCardFinal,
  isFinalHead,
  latestPlays,
  playsToHead,
  leadSeries,
  marginAt,
  periodEndOrder,
  periodLabel,
  periodLine,
  playheadOrder,
  playsThrough,
  playerHasShots,
  playerLine,
  scoreAt,
  scoringRuns,
  shotZones,
  shotsAt,
  teamTotals,
  type ShotView,
} from "@/lib/research/studio/mockupLive";
import { possessionAt } from "@/lib/research/studio/livePossession";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import { GameBox } from "./game/GameBox";
import { GameClubBars } from "./game/GameClubBars";
import { GameLastScores } from "./game/GameLastScores";
import { GameLeadChart } from "./game/GameLeadChart";
import { GameLogSheet } from "./game/GameLogSheet";
import { GamePlayerStrip } from "./game/GamePlayerStrip";
import { GamePlayheadBar } from "./game/GamePlayheadBar";
import { GameRuns } from "./game/GameRuns";
import { GameScore } from "./game/GameScore";
import { GameScoringSummary } from "./game/GameScoringSummary";
import { GameShotChart } from "./game/GameShotChart";

/** The playhead, the shot view and the box score's club, all kept in the URL. */
export interface LiveState {
  play: number | null;
  shots: ShotView;
  /** True when the box score shows the club the player is not on. */
  boxOther: boolean;
  onPlay: (order: number | null) => void;
  onShots: (view: ShotView) => void;
  onBoxOther: (other: boolean) => void;
}

function SavedHalves({
  game,
  halves,
}: {
  game: NonNullable<MockupLive["game"]>;
  halves: { away: number[] | null; home: number[] | null };
}) {
  const periods = Math.max(halves.away?.length ?? 0, halves.home?.length ?? 0);
  if (periods === 0) return null;
  return (
    <div>
      <p className="text-caption font-medium text-fg-subtle">Scoring summary</p>
      <table className="mt-2 w-full border-separate border-spacing-y-1 text-label tabular-nums">
        <thead>
          <tr>
            <th scope="col" className="px-2 text-left font-medium">
              <span className="sr-only">Period</span>
            </th>
            <th scope="col" className="px-2 text-right font-medium">
              {game.away.abbr}
            </th>
            <th scope="col" className="px-2 text-right font-medium">
              {game.home.abbr}
            </th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: periods }, (_, index) => (
            <tr key={index}>
              <th scope="row" className="px-2 text-left font-medium text-fg">
                {index < 2 ? `H${index + 1}` : index === 2 ? "OT" : `${index - 1}OT`}
              </th>
              <td className="px-2 text-right text-fg">{halves.away?.[index] ?? "—"}</td>
              <td className="px-2 text-right text-fg">{halves.home?.[index] ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One finished game. Every panel reads the tape as of the playhead. */
export function GameMock({
  row,
  state,
  headshotKey,
  halves,
}: {
  row: MockupLive | undefined;
  state: LiveState;
  headshotKey: string | null;
  halves?: { away: number[] | null; home: number[] | null } | null;
}) {
  if (!row || row.missing === "no-game" || !row.game) {
    return <p className="mt-5 text-body text-fg-muted">No finished game for this club.</p>;
  }
  if (row.missing === "no-plays" || !row.plays) {
    return (
      <div className="mt-5 flex flex-col gap-4">
        {halves ? <SavedHalves game={row.game} halves={halves} /> : null}
        <p className="text-body text-fg-muted">This game&apos;s plays were not saved.</p>
      </div>
    );
  }
  const { game, plays } = row;
  const head = playheadOrder(plays, state.play);
  const seen = playsThrough(plays, head);
  const current = seen[seen.length - 1];
  const last = plays[plays.length - 1]?.order ?? null;
  const pick = (order: number) => state.onPlay(order === last ? null : order);
  const side = game.home.abbr === row.teamAbbr ? "home" : "away";
  const other = side === "away" ? "home" : "away";
  const totals = teamTotals(plays, head, game.away.abbr, game.home.abbr);
  const himHasShots = playerHasShots(plays, head, row.playerName);
  const fallback = state.shots === "him" && !himHasShots;
  const view: ShotView = fallback ? "both" : state.shots;
  const chart = shotsAt(plays, head, view, row.playerName);
  const kind = row.periods;
  const periods = periodLine(plays, head, kind);
  const ends = Object.fromEntries(periods.map((period) => [period.period, periodEndOrder(plays, period.period, head)]));
  const score = scoreAt(plays, head);
  const runs = scoringRuns(plays, head);
  const atLast = isFinalHead(plays, head);
  const final = gameCardFinal(row.status, plays, head);
  const live = row.status === "live";
  const steps = adjacentScoring(plays, head);
  const minutes = { rosters: row.rosters, away: game.away.abbr, home: game.home.abbr, kind };
  return (
    <div className="@container mt-5 flex flex-col gap-5">
      <GameScore
        game={game}
        score={score}
        margin={marginAt(plays, head, game.away.abbr, game.home.abbr)}
        final={final}
        clock={current?.clock ?? null}
        period={current?.period ?? null}
        kind={kind}
        live={live}
        possession={live ? possessionAt(plays, head, game.away.abbr, game.home.abbr) : null}
      />
      <GameScoringSummary game={game} summary={scoringSummary(periods, score)} period={current?.period ?? null} ends={ends} onPick={pick} />
      <GamePlayheadBar prev={steps.prev} next={steps.next} atLast={atLast} live={live} onPick={pick} onFinal={() => state.onPlay(null)} />
      <GameLeadChart
        club={game[side]}
        opponent={game[other]}
        points={clubLead(leadSeries(plays, head, kind), side)}
        run={biggestRun(runs)}
        playhead={head}
        kind={kind}
        onPick={pick}
      />
      <GameRuns runs={runs} playhead={head} kind={kind} onPick={pick} />
      {row.playerName ? <GamePlayerStrip name={row.playerName} headshotKey={headshotKey} line={playerLine(plays, head, row.playerName, minutes)} /> : null}
      <div className="grid grid-cols-1 gap-5 @3xl:grid-cols-2">
        <GameShotChart
          shots={chart}
          zones={shotZones(chart)}
          view={state.shots}
          fallback={fallback}
          spotsSaved={row.spotsSaved}
          score={score}
          away={game.away.abbr}
          home={game.home.abbr}
          period={current?.period == null ? null : periodLabel(current.period, kind)}
          clock={current?.clock ?? null}
          final={final}
          homeColor={game.home.color}
          onView={state.onShots}
          onPick={pick}
        />
        <GameLastScores latest={latestPlays(plays, head)} all={playsToHead(plays, head)} playhead={head} onPick={pick} />
      </div>
      <GameClubBars game={game} away={totals.away} home={totals.home} />
      <GameBox
        rows={boxScore(plays, head, minutes)}
        rosters={row.rosters}
        headshots={row.headshots}
        playerName={row.playerName}
        away={game.away.abbr}
        home={game.home.abbr}
        club={state.boxOther ? other : side}
        onClub={(next) => state.onBoxOther(next !== side)}
      />
      <GameLogSheet plays={plays} playhead={head} playerName={row.playerName} onPick={pick} />
      <p className="text-caption text-fg-faint">
        {game.away.abbr} @ {game.home.abbr} · {formatWeekdayDate(game.date)}
      </p>
    </div>
  );
}
