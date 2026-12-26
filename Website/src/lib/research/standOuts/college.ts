import type { Game, GameTeam, Team } from "@/data/types";
import { formatMatchup, formatPercent } from "@/lib/format";
import type { MockupTop25Club } from "@/lib/research/studio/mockupTop25";
import { hasStudioLine } from "@/lib/research/studio/studioSlate";
import { restEdge, restEdgeSentence, type MockupRestClub } from "@/lib/research/studio/teamRest";
import { hitRateTone, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";

/** A rest gap of one day is the middle the page paints as warn. Two or more is large. */
export const LARGE_REST_GAP = 2;

/** A ranked club on the board or the Odds card. Rank is a fact about tonight, not a sample. */
export function rankedClubFinding(game: Game, side: GameTeam, href: string | null, named: boolean): StandOut | null {
  if (side.rank == null) return null;
  return {
    id: `rank:${game.id}:${side.team.id}`,
    tone: "good",
    subject: side.team.nickname,
    figure: `#${side.rank}`,
    text: named ? `${formatMatchup(game)} · AP #${side.rank}` : `AP #${side.rank}`,
    href,
    targets: [standOutTargets.team(side.team.id)],
  };
}

/** The Team page's ranked club, from the latest saved poll the hero already shows. */
export function teamRankedFinding(team: Team, rank: number | null): StandOut | null {
  if (rank == null) return null;
  return {
    id: `rank:${team.id}`,
    tone: "good",
    subject: team.nickname,
    figure: `#${rank}`,
    text: `AP #${rank}`,
    href: null,
    targets: [standOutTargets.hero],
  };
}

/** A game with no saved spread, moneyline or total. */
export function missingLineFinding(game: Game, href: string | null, named: boolean): StandOut | null {
  if (hasStudioLine(game)) return null;
  const matchup = formatMatchup(game);
  return {
    id: `line:${game.id}`,
    tone: "bad",
    subject: matchup,
    figure: "None",
    text: named ? `${matchup} · No line was saved before tip` : "No line was saved before tip",
    href,
    targets: [standOutTargets.line(game.id)],
  };
}

/** One club with at least two more days off than the other. Unknown rest stays out. */
export function restGapFinding(away: MockupRestClub, home: MockupRestClub): StandOut | null {
  const edge = restEdge(away.restDays, home.restDays);
  if (edge === null || Math.abs(edge) < LARGE_REST_GAP) return null;
  const fresher = edge > 0 ? away : home;
  const sentence = restEdgeSentence(away, home);
  if (!sentence) return null;
  return {
    id: `rest:${fresher.team.id}`,
    tone: "good",
    subject: fresher.team.nickname,
    figure: `+${Math.abs(edge)}`,
    text: sentence,
    href: null,
    targets: [standOutTargets.rest],
  };
}

/**
 * Wins against AP Top 25 opponents. A sample under five, or a rate that is
 * not far from even, stays out.
 */
export function top25RecordFinding(club: MockupTop25Club): StandOut | null {
  const record = club.tiles.top25;
  if (!record) return null;
  const total = record.wins + record.losses;
  const tone = hitRateTone(record.wins, total);
  if (!tone || total <= 0) return null;
  return {
    id: `top25:${club.team.id}`,
    tone,
    subject: club.team.nickname,
    figure: formatPercent(record.wins / total),
    text: `Won ${record.wins} of ${total} this season vs Top 25`,
    href: null,
    targets: [standOutTargets.top25],
  };
}
