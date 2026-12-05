import type { Game, GameLines, GameRosters, MatchupSample, StatWindow } from "@/data/types";
import type { ResearchLinks } from "@/lib/routes";
import type { EdgeStat } from "../../studio/scoringEdge";
import { absenceStandOuts, lineRecordStandOuts } from "../gameLines";
import { formStandOuts } from "../lineups";
import { featuredPropStandOuts } from "../props";
import { pickStandOuts, type StandOut } from "../standOut";

export interface StudioMatchupInput {
  game: Game;
  rosters: GameRosters;
  /** Null when the game has no lines posted. */
  lines: GameLines | null;
  /** The sample and the duel stat on screen. */
  window: StatWindow | MatchupSample;
  stat: EdgeStat;
  links: ResearchLinks;
}

/**
 * Studio Matchup, for the game, sample and duel stat on screen: its lines
 * backed by a clear record, the featured props that have clearly been
 * hitting or missing, who is hot or cold on the stat, and who is out.
 */
export function studioMatchupStandOuts({ window, stat, ...game }: StudioMatchupInput): StandOut[] {
  return studioMatchupViews(game)(window, stat);
}

/**
 * One game's stand-outs for any sample and duel stat. Only the form findings
 * depend on those, so every view shares the other findings' objects and a
 * page that sends all views sends each of those once.
 */
export function studioMatchupViews({ game, rosters, lines, links }: Omit<StudioMatchupInput, "window" | "stat">) {
  const players = [rosters.away, rosters.home].flatMap((roster) => [...roster.starters, ...roster.bench]);
  const here = { named: false, href: () => null };
  const records = lines
    ? lineRecordStandOuts([{ game, offers: [...lines.spread, ...lines.total, ...lines.moneyline, ...lines.derivatives] }], here)
    : [];
  const props = featuredPropStandOuts(players, links);
  const absences = [rosters.away, rosters.home].flatMap((roster) => roster.injuries.map((entry) => ({ game, entry, teamAbbr: roster.team.abbr })));
  const [availability, gains] = absenceStandOuts(absences, here);
  return (window: StatWindow | MatchupSample, stat: EdgeStat): StandOut[] =>
    pickStandOuts([records, props, formStandOuts(players, window, stat, links), availability, gains]);
}
