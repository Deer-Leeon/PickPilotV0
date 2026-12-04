import type { GameRosters, RotationPlayer, StatWindow } from "@/data/types";
import { formatAverage, formatSigned } from "@/lib/format";
import type { ResearchLinks } from "@/lib/routes";
import { edgeValue, type EdgeStat } from "../studio/scoringEdge";
import { availabilityStandOut, isStandOut, ruledOut } from "./injuries";
import { featuredPropStandOuts } from "./props";
import { formSwing, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";
import { samplePhrase } from "./wording";

/**
 * The recent window form is measured over. The season window has nothing
 * recent to compare with itself, so it falls back to the last five.
 */
export const RECENT_WINDOW: Record<StatWindow, { window: "l3" | "l5"; games: number }> = {
  l3: { window: "l3", games: 3 },
  l5: { window: "l5", games: 5 },
  season: { window: "l5", games: 5 },
};

/**
 * Players whose recent output on a stat is well above (hot) or well below
 * (cold) their season, biggest swing first. On Season the last five stand
 * for recent form.
 */
export function formStandOuts(players: readonly RotationPlayer[], window: StatWindow, stat: EdgeStat, links: ResearchLinks): StandOut[] {
  const recent = RECENT_WINDOW[window];
  const found: { item: StandOut; size: number }[] = [];
  for (const { player, averages } of players) {
    const season = edgeValue(averages.season, stat);
    const latest = edgeValue(averages[recent.window], stat);
    const swing = formSwing(latest, season);
    if (!swing) continue;
    found.push({
      size: Math.abs(swing.change),
      item: {
        id: `form:${player.id}`,
        tone: swing.tone,
        subject: player.name,
        figure: formatSigned(swing.change),
        text: `${formatAverage(latest)} ${stat} ${samplePhrase(recent.window)} · ${formatAverage(season)} ${samplePhrase("season")}`,
        href: links.player(player.id),
        targets: [standOutTargets.player(player.id), standOutTargets.team(player.teamId)],
      },
    });
  }
  return found.sort((a, b) => b.size - a.size || a.item.id.localeCompare(b.item.id)).map(({ item }) => item);
}

/**
 * The Lineups tab: who is running hot or cold on points, the featured props
 * that have clearly been hitting or missing (or carry a grade at either
 * end), and who is ruled out. Bench players are included; the page opens the
 * full rotation to show one. Only OUT is called out, because the lineup card
 * lists exactly those players, so each one has a spot to light.
 */
export function lineupStandOuts(rosters: GameRosters, window: StatWindow, links: ResearchLinks): StandOut[] {
  const players = [rosters.away, rosters.home].flatMap((roster) => [...roster.starters, ...roster.bench]);
  const absences = ruledOut(
    [
      { gameId: rosters.gameId, roster: rosters.away },
      { gameId: rosters.gameId, roster: rosters.home },
    ],
    links,
  );
  return pickStandOuts([
    formStandOuts(players, window, "PTS", links),
    featuredPropStandOuts(players, links),
    absences.map(({ entry, abbr, href }) => availabilityStandOut(entry, abbr, href)).filter(isStandOut),
  ]);
}
