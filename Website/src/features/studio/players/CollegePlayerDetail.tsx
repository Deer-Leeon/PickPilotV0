"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SideScroller } from "@/components/ui/SideScroller";
import type { Team } from "@/data/types";
import { formatAverage, formatWeekdayDate } from "@/lib/format";
import { SAMPLE_WINDOWS, sampleOptions, type SampleWindow } from "@/lib/research/sample";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { collegePlayerAverages, type CollegePlayerLogGame, type CollegeRosterPlayer } from "@/lib/research/studio/collegePlayers";
import { cn } from "@/lib/cn";
import { sectionTitle } from "../shared/styles";
import { CollegePlayerChange } from "./CollegePlayerRoster";

const FIGURES = [
  ["min", "MIN"],
  ["pts", "PTS"],
  ["reb", "REB"],
  ["ast", "AST"],
  ["fg3m", "3PM"],
] as const;

function shown(value: number | null): string {
  return value === null ? "—" : formatAverage(value);
}

function cell(value: number | null): string {
  return value === null ? "—" : String(value);
}

function fieldGoals(game: CollegePlayerLogGame): string {
  if (game.fgm === null && game.fga === null) return "—";
  if (game.fgm === null || game.fga === null) return "—";
  return `${game.fgm}-${game.fga}`;
}

/** One college player: initials, window averages, and the games he played. */
export function CollegePlayerDetail({
  player,
  team,
  opponent,
  isHome,
  log,
  window,
  onWindow,
  change,
}: {
  player: CollegeRosterPlayer;
  team: Team;
  opponent: Team;
  isHome: boolean;
  log: readonly CollegePlayerLogGame[];
  window: SampleWindow;
  onWindow: (window: SampleWindow) => void;
  change: {
    away: Team;
    home: Team;
    awayPlayers: readonly CollegeRosterPlayer[];
    homePlayers: readonly CollegeRosterPlayer[];
    hrefFor: (id: string) => string;
  };
}) {
  const averages = collegePlayerAverages(log, window);
  const newest = [...log].reverse();
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5 p-4 sm:p-5">
      <header {...flashKey(standOutTargets.hero)} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-4">
          <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-12 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-title font-bold tracking-tight break-words text-fg">{player.name}</h2>
            <p className="text-label text-fg-muted">
              {player.position} · {team.abbr} {isHome ? "vs" : "@"} {opponent.abbr}
            </p>
          </div>
        </div>
        <CollegePlayerChange
          current={player}
          away={change.away}
          home={change.home}
          awayPlayers={change.awayPlayers}
          homePlayers={change.homePlayers}
          selectedId={player.id}
          hrefFor={change.hrefFor}
        />
      </header>

      <section {...flashKey(standOutTargets.averages)} className="@container rounded-xl bg-card p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className={sectionTitle}>Averages</h3>
          <SideScroller className="min-w-0">
            <SegmentedControl label="Sample" options={sampleOptions(SAMPLE_WINDOWS)} value={window} onChange={onWindow} font="sans" />
          </SideScroller>
        </div>
        {averages.games === 0 ? (
          <p className="mt-3 text-body text-fg-muted">No games</p>
        ) : (
          <>
            <p className="mt-2 text-caption text-fg-subtle">{averages.games} {averages.games === 1 ? "game" : "games"}</p>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-center tabular-nums @md:grid-cols-5">
              {FIGURES.map(([key, label]) => (
                <div key={key}>
                  <dt className="text-caption text-fg-subtle">{label}</dt>
                  <dd className={cn("text-body font-semibold", averages[key] === null ? "text-fg-muted" : "text-fg")}>{shown(averages[key])}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </section>

      <section {...flashKey(standOutTargets.log)} className="@container rounded-xl bg-card p-4">
        <h3 className={sectionTitle}>Game log</h3>
        {newest.length === 0 ? (
          <p className="mt-3 text-body text-fg-muted">No games</p>
        ) : (
          <ol className="mt-3 flex flex-col gap-2">
            {newest.map((game) => (
              <li key={game.id} className="rounded-lg bg-raised px-3 py-2">
                <p className="text-label text-fg-muted">
                  {formatWeekdayDate(game.date)} · {game.isHome ? "vs" : "@"} {game.opponentAbbr}
                </p>
                <p className="mt-1 text-body tabular-nums text-fg">
                  <span className="text-fg-subtle">MIN </span>
                  {cell(game.min)}
                  <span className="text-fg-subtle"> PTS </span>
                  {cell(game.pts)}
                  <span className="text-fg-subtle"> REB </span>
                  {cell(game.reb)}
                  <span className="text-fg-subtle"> AST </span>
                  {cell(game.ast)}
                  <span className="text-fg-subtle"> 3PM </span>
                  {cell(game.fg3m)}
                  <span className="text-fg-subtle"> FG </span>
                  {fieldGoals(game)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
