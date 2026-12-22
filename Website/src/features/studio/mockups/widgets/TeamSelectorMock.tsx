"use client";

import { formatGameCount, formatWeekdayDate } from "@/lib/format";
import type { MockupNight } from "@/lib/research/studio/mockupNight";
import { TeamSelector } from "../../shared/teams/TeamSelector";
import { useMatchupHref } from "../../shared/useMatchupHref";

/** Every game on the night of his club's game, as logo pairs. Each logo opens that game on Matchup. */
export function TeamSelectorMock({ league, night }: { league: string; night: MockupNight | undefined }) {
  const hrefFor = useMatchupHref(league);
  if (!night?.gameDate || night.games.length === 0) {
    return <p className="mt-5 text-body text-fg-muted">No saved game for {night?.team.nickname ?? "this club"}.</p>;
  }
  const date = formatWeekdayDate(night.gameDate);
  return (
    <div className="mt-5">
      <TeamSelector
        games={night.games}
        currentId={night.gameId}
        hrefFor={(game) => hrefFor(game, game.date)}
        label={`Games on ${date}`}
        caption={`${date} · ${formatGameCount({ gameCount: night.games.length })}`}
      />
    </div>
  );
}
