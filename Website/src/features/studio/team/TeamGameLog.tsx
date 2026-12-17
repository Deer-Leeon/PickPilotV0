"use client";

import { formatShortDate } from "@/lib/format";
import { formatSpread } from "@/lib/research/odds";
import { teamLog, teamMark, type TeamNight, type TeamResultMarket } from "@/lib/research/team/teamLog";

/** The chart's games, newest first: the score, the line on screen, and the box totals. */
export function TeamGameLog({
  nights,
  market,
  abbr,
}: {
  nights: readonly TeamNight[];
  market: TeamResultMarket;
  abbr: Readonly<Record<string, string>>;
}) {
  const games = teamLog(nights, market);
  if (games.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {games.map((game) => {
        const mark = teamMark(game, market);
        return (
          <li key={game.id} className="flex flex-col gap-0.5 rounded-lg bg-raised px-3 py-2 @md:flex-row @md:items-baseline @md:justify-between @md:gap-3">
            <span className="text-body text-fg">
              <span className="text-fg-muted">{formatShortDate(game.date)}</span> {game.atHome ? "vs" : "@"} {abbr[game.opponentId] ?? game.opponentId.toUpperCase()}
            </span>
            <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-body tabular-nums">
              <span data-fit="line" className="whitespace-nowrap text-fg">
                {game.score}–{game.opponentScore}
              </span>
              <span data-fit="price" className="whitespace-nowrap text-fg-muted">
                {lineOf(game, market, mark)}
              </span>
              <span className="whitespace-nowrap text-fg-muted">{boxOf(game)}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function lineOf(game: TeamNight, market: TeamResultMarket, mark: ReturnType<typeof teamMark>): string {
  if (mark === "push") return "Push";
  if (market === "win") return mark === "hit" ? "W" : "L";
  if (market === "spread") return game.spread === null ? "" : formatSpread(game.spread);
  return game.total === null ? "" : `O ${game.total}`;
}

function boxOf(game: TeamNight): string {
  if (game.pts === null || game.reb === null || game.ast === null) return "";
  return `${game.pts} pts · ${game.reb} reb · ${game.ast} ast`;
}
