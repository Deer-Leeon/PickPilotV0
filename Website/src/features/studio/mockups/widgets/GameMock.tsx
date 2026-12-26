"use client";

import { useState } from "react";
import { formatWeekdayDate } from "@/lib/format";
import { biggestRun, clubLead, scoringSummary } from "@/lib/research/studio/liveSummary";
import {
  adjacentScoring,
  boxScore,
  gameCardFinal,
  isFinalHead,
  playsToHead,
  leadSeries,
  liveBoardScore,
  marginOf,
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
  type ShotResultView,
  type ShotView,
} from "@/lib/research/studio/mockupLive";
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
  result: ShotResultView;
  /** True when the box score shows the club the player is not on. */
  boxOther: boolean;
  onPlay: (order: number | null) => void;
  onShots: (view: ShotView) => void;
  onResult: (result: ShotResultView) => void;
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
  const rows = Array.from({ length: periods }, (_, index) => ({
    period: index + 1,
    label: index < 2 ? `H${index + 1}` : index === 2 ? "OT" : `${index - 1}OT`,
    away: halves.away?.[index] ?? null,
    home: halves.home?.[index] ?? null,
  }));
  const complete = rows.every((row) => row.away !== null && row.home !== null);
  const total = complete
    ? { away: rows.reduce((sum, row) => sum + (row.away ?? 0), 0), home: rows.reduce((sum, row) => sum + (row.home ?? 0), 0) }
    : { away: null, home: null };
  return <GameScoringSummary game={game} summary={scoringSummary(rows, total)} period={null} ends={{}} />;
}

/** One finished game. Every panel reads the tape as of the playhead. */
export function GameMock({
  row,
  state,
  headshotKey,
  halves,
  scoreMeta = true,
}: {
  row: MockupLive | undefined;
  state: LiveState;
  headshotKey: string | null;
  halves?: { away: number[] | null; home: number[] | null } | null;
  /** False on a live Matchup, where the night strip holds the clock. */
  scoreMeta?: boolean;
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
  return <GameMockTape row={row} game={row.game} plays={row.plays} state={state} headshotKey={headshotKey} scoreMeta={scoreMeta} />;
}

/** The saved tape, with the playhead, the clock and the box. */
function GameMockTape({
  row,
  game,
  plays,
  state,
  headshotKey,
  scoreMeta,
}: {
  row: MockupLive;
  game: NonNullable<MockupLive["game"]>;
  plays: NonNullable<MockupLive["plays"]>;
  state: LiveState;
  headshotKey: string | null;
  scoreMeta: boolean;
}) {
  const live = row.status === "live";
  const head = playheadOrder(plays, live ? null : state.play);
  const seen = playsThrough(plays, head);
  const current = seen[seen.length - 1];
  const last = plays[plays.length - 1]?.order ?? null;
  const [picked, setPicked] = useState<number | null>(null);
  const pick = (order: number) => {
    if (live) {
      setPicked(order);
      return;
    }
    setPicked(null);
    state.onPlay(order === last ? null : order);
  };
  const chosen = picked !== null && seen.some((play) => play.order === picked) ? picked : null;
  const chosenPlay = chosen === null ? null : (seen.find((play) => play.order === chosen) ?? null);
  const side = game.home.abbr === row.teamAbbr ? "home" : "away";
  const other = side === "away" ? "home" : "away";
  const totals = teamTotals(plays, head, game.away.abbr, game.home.abbr);
  const him = row.playerName.length > 0;
  const himHasShots = him && playerHasShots(plays, head, row.playerName);
  const fallback = him && state.shots === "him" && !himHasShots;
  const view: ShotView = state.shots === "him" && !himHasShots ? "both" : state.shots;
  const clubs = { away: game.away.abbr, home: game.home.abbr };
  const chart = shotsAt(plays, head, view, row.playerName, clubs, state.result);
  const zoneShots = shotsAt(plays, head, view, row.playerName, clubs);
  const kind = row.periods;
  const periods = periodLine(plays, head, kind);
  const ends = Object.fromEntries(periods.map((period) => [period.period, periodEndOrder(plays, period.period, head)]));
  const tapeScore = scoreAt(plays, head);
  const runs = scoringRuns(plays, head);
  const atLast = isFinalHead(plays, head);
  const final = gameCardFinal(row.status, plays, head);
  const score = live && atLast ? liveBoardScore(tapeScore, row.score) : tapeScore;
  const steps = adjacentScoring(plays, head);
  const minutes = { rosters: row.rosters, away: game.away.abbr, home: game.home.abbr, kind };
  return (
    <div className="@container mt-5 flex flex-col gap-5">
      <GameScore
        game={game}
        score={score}
        margin={marginOf(score, game.away.abbr, game.home.abbr)}
        final={final}
        clock={current?.clock ?? null}
        period={current?.period ?? null}
        kind={kind}
        meta={scoreMeta}
      />
      <GameScoringSummary game={game} summary={scoringSummary(periods, tapeScore)} period={current?.period ?? null} ends={ends} onPick={pick} />
      {live ? null : <GamePlayheadBar prev={steps.prev} next={steps.next} atLast={atLast} live={live} onPick={pick} onFinal={() => state.onPlay(null)} />}
      <GameLeadChart
        club={game[side]}
        opponent={game[other]}
        away={game.away}
        home={game.home}
        points={clubLead(leadSeries(plays, head, kind), side)}
        run={biggestRun(runs)}
        playhead={head}
        kind={kind}
        onPick={pick}
      />
      <GameRuns runs={runs} playhead={head} kind={kind} onPick={pick} />
      {row.playerName ? <GamePlayerStrip name={row.playerName} headshotKey={headshotKey} line={playerLine(plays, head, row.playerName, minutes)} /> : null}
      <div className="grid grid-cols-1 items-stretch gap-5 @3xl:grid-cols-2">
        <GameShotChart
          shots={chart}
          zones={shotZones(zoneShots)}
          view={view}
          result={state.result}
          fallback={fallback}
          him={him}
          spotsSaved={row.spotsSaved}
          score={tapeScore}
          away={game.away.abbr}
          home={game.home.abbr}
          period={current?.period == null ? null : periodLabel(current.period, kind)}
          clock={current?.clock ?? null}
          final={final}
          selected={chosen}
          selectedPlay={chosenPlay}
          onView={state.onShots}
          onResult={state.onResult}
          onSelect={setPicked}
        />
        <div className="@3xl:relative">
          <GameLastScores
            all={playsToHead(plays, head)}
            away={game.away}
            home={game.home}
            view={view}
            playerName={row.playerName}
            playhead={head}
            focus={chosen}
            live={live}
            onPick={(order) => {
              setPicked(order);
              if (!live && chosen === null) state.onPlay(order === last ? null : order);
            }}
          />
        </div>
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
      <GameLogSheet plays={plays} away={game.away} home={game.home} playhead={head} playerName={row.playerName} onPick={pick} />
      <p className="text-caption text-fg-faint">
        {game.away.abbr} @ {game.home.abbr} · {formatWeekdayDate(game.date)}
      </p>
    </div>
  );
}
