"use client";

import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { teamChart, teamMark, type TeamNight, type TeamResultMarket } from "@/lib/research/team/teamLog";

/** Labels under the bars fit last 10. A longer window leaves them to the log. */
const LABELS_FIT = 10;

/** Hits and misses, oldest on the left. A push and a game with no line stay off the drawing. */
export function TeamResultChart({
  nights,
  market,
  abbr,
}: {
  nights: readonly TeamNight[];
  market: TeamResultMarket;
  abbr: Readonly<Record<string, string>>;
}) {
  const games = teamChart(nights, market);
  const labeled = games.length > 0 && games.length <= LABELS_FIT;
  const name = (id: string) => abbr[id] ?? id.toUpperCase();
  return (
    <div {...flashKey(standOutTargets.chart)} className="@container">
      {games.length === 0 ? (
        <p className="py-6 text-body text-fg-muted">No matching games</p>
      ) : (
        <>
          <div className="flex h-36 items-end gap-px">
            {games.map((game) => {
              const hit = teamMark(game, market) === "hit";
              return (
                <div key={game.id} className="flex h-full min-w-0 flex-1 flex-col justify-end">
                  <div className={cn("w-full rounded-t-sm", hit ? "h-full bg-good" : "h-2/5 bg-bad")} />
                </div>
              );
            })}
          </div>
          {labeled ? (
            <>
              <div className="mt-1 hidden gap-px @md:flex">
                {games.map((game) => (
                  <span key={game.id} className="min-w-0 flex-1 text-center text-caption text-fg-muted">
                    {name(game.opponentId)}
                  </span>
                ))}
              </div>
              <ul className="mt-3 flex flex-col gap-1 @md:hidden">
                {games.map((game) => (
                  <li key={game.id} className="text-caption text-fg-muted">
                    {name(game.opponentId)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
