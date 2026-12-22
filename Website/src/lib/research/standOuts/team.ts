import type { MatchupSample } from "@/data/types";
import { formatPercent, formatStreak } from "@/lib/format";
import { teamRate, teamSample, teamStreak, type TeamNight, type TeamResultMarket } from "@/lib/research/team/teamLog";
import { hitRateTone, MIN_STAND_OUT_SAMPLE, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";
import { samplePhrase, sampleRecord } from "./wording";

const SUBJECT: Record<TeamResultMarket, string> = { win: "Wins", spread: "Spread", total: "Total" };

function phrase(window: MatchupSample, games: number, opponent: string | null): string {
  const sample = samplePhrase(window, games);
  return window === "h2h" && opponent ? `${sample} vs ${opponent}` : sample;
}

function sentence(market: TeamResultMarket, hits: number, total: number, sample: string): string {
  const record = sampleRecord(hits, total, sample);
  if (market === "spread") return `Covered in ${record}`;
  if (market === "total") return `Went over in ${record}`;
  return `Won ${record}`;
}

/**
 * The team page's findings: the window's rate, when it is far enough from
 * even, and a streak of the same length. A short sample, including a short
 * head to head, is left out.
 */
export function teamStandOuts(
  nights: readonly TeamNight[],
  window: MatchupSample,
  market: TeamResultMarket,
  opponentId: string | null,
  opponentAbbr: string | null,
): StandOut[] {
  const games = teamSample(nights, window, opponentId);
  const rate = teamRate(games, market);
  const tone = rate.rate === null ? null : hitRateTone(rate.hits, rate.total);
  const rateFinding: StandOut[] =
    tone && rate.rate !== null
      ? [
          {
            id: `rate-${market}-${window}`,
            tone,
            subject: SUBJECT[market],
            figure: formatPercent(rate.rate),
            text: sentence(market, rate.hits, rate.total, phrase(window, games.length, opponentAbbr)),
            href: null,
            targets: [standOutTargets.chart],
          },
        ]
      : [];
  const streak = teamStreak(nights);
  const streakFinding: StandOut[] =
    streak && streak.length >= MIN_STAND_OUT_SAMPLE
      ? [
          {
            id: "streak",
            tone: streak.side === "W" ? "good" : "bad",
            subject: "Streak",
            figure: formatStreak(streak),
            text: streak.side === "W" ? `Won ${streak.length} in a row` : `Lost ${streak.length} in a row`,
            href: null,
            targets: [standOutTargets.hero],
          },
        ]
      : [];
  return pickStandOuts([rateFinding, streakFinding]);
}
