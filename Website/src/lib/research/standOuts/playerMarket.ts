import type { PlayerResearch, StatId } from "@/data/types";
import { formatAverage, formatPercent, formatSigned, lastName } from "@/lib/format";
import { gradeTone, isTopGrade } from "../grades";
import { PROP_WINDOWS, propWindowGames, type PropWindow } from "../propWindows";
import { summarizeComps } from "../similar";
import { chartResearch, chartStat, offeredChartStats } from "../chartMarket";
import { chartWindow } from "../logFilters";
import { pickLabel } from "../propWording";
import { STAT_FAMILIES, hasForm, statValues } from "../stats";
import { POSITION_GROUP_NAMES, splitName } from "../studio/breakdownLabels";
import { computeHitRate } from "../hitRate";
import { recentForm, teammateSplit } from "./signals";
import { defenseTone, splitStandOuts } from "./splits";
import { MIN_STAND_OUT_SAMPLE, hitRateTone, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets, type SplitKind } from "./targets";
import { overRecord, samplePhrase } from "./wording";

/** Similar players are few, so the bar is lower here than on the boards: three results are enough to say something. */
const MIN_COMPS_SAMPLE = 3;

/** What a player page draws, so its findings point only at things on screen. */
export interface PlayerPageShows {
  /** The breakdown rows the page lists. */
  splits: readonly SplitKind[];
  /** Whether it shows how similar players fared. */
  similar: boolean;
}

/** Studio Players draws the zones on its Shot zones tab, and nothing about similar players. */
export const STUDIO_PLAYER_SHOWS: PlayerPageShows = { splits: ["zone"], similar: false };

export interface PlayerMarketStandOutInput {
  research: PlayerResearch;
  /** The market on screen. A market he has not posted has nothing to say. */
  stat: StatId;
  window: PropWindow;
}

/**
 * A player page in Studio or Broadcast, for the market and window on screen:
 * the hit rate the chart's headline states, the grade, tonight's defense
 * against his position and against the parts of his game that make the market,
 * recent form, the split without a teammate who is out, how similar players
 * fared, and the schedule. Only what the page `shows` is called out, and each
 * finding points at the spot that shows it.
 */
export function playerMarketStandOuts({ research: whole, stat, window }: PlayerMarketStandOutInput, shows: PlayerPageShows): StandOut[] {
  if (!whole.props.some((entry) => entry.stat === stat)) return [];
  const research = chartResearch(whole, stat);
  const { player, opponent, gameLog, priorLog, upcoming, teammateOut } = research;
  const olderLog = research.olderLog ?? [];
  const prop = research.props.find((entry) => entry.stat === stat);
  if (!prop) return [];
  const statLabel = STAT_FAMILIES[stat].shortLabel;
  const games = propWindowGames(gameLog, priorLog, opponent.abbr, window, olderLog);
  const values = statValues(games, stat);
  const worded = { milestone: prop.milestone, book: prop.over.book };
  const hit = computeHitRate(values, prop.line);
  const phrase = samplePhrase(window, games.length);
  const record =
    hit.total >= MIN_STAND_OUT_SAMPLE
      ? overRecord(prop.line, stat, hit.hits, hit.total, phrase, worded)
      : `${pickLabel({ stat, line: prop.line, ...worded })} · ${hit.total > 0 ? phrase : `no games ${phrase}`}`;
  const kinds: StandOut[][] = [];

  // The same games and the same count as the chart. No decided games means nothing to say, never 0%.
  const rateTone = hitRateTone(hit.hits, hit.total);
  if (rateTone && hit.rate !== null) {
    kinds.push([
      { id: "hit-rate", tone: rateTone, subject: "Prop hit rate", figure: formatPercent(hit.rate), text: record, href: null, targets: [standOutTargets.hitRate, standOutTargets.chart] },
    ]);
  }

  // The grade is data. It is only sorted into good or bad here.
  if (prop.grade && (isTopGrade(prop.grade) || gradeTone(prop.grade) === "bad")) {
    kinds.push([
      { id: "grade", tone: isTopGrade(prop.grade) ? "good" : "bad", subject: "Prop grade", figure: prop.grade, text: record, href: null, targets: [standOutTargets.prop, standOutTargets.chart] },
    ]);
  }

  const dvp = upcoming.oppRanks.dvp;
  const dvpTone = !STAT_FAMILIES[stat].lowerIsBetter && typeof dvp === "number" && Number.isFinite(dvp) ? defenseTone(dvp) : null;
  kinds.push([
    ...(dvpTone
      ? [
          {
            id: "defense",
            tone: dvpTone,
            subject: `${opponent.abbr} vs ${player.matchupPosition}`,
            figure: `#${dvp}`,
            text: `${dvpTone === "good" ? "Soft" : "Tough"} matchup`,
            href: null,
            targets: [standOutTargets.hero],
          } satisfies StandOut,
        ]
      : []),
    ...splitStandOuts(research, stat, splitName, shows.splits),
  ]);

  const form = hasForm(stat) && window !== "h2h" && window !== "prior" ? recentForm(values) : null;
  if (form) {
    kinds.push([
      {
        id: "form",
        tone: form.swing.tone,
        subject: "Recent form",
        figure: formatSigned(form.swing.change),
        text: `${formatAverage(form.recent)} ${statLabel} ${samplePhrase("l5")} · ${formatAverage(form.season)} ${samplePhrase("season")}`,
        href: null,
        targets: [standOutTargets.chart],
      },
    ]);
  }

  const mateId = teammateOut?.playerId ?? null;
  const split = mateId && hasForm(stat) ? teammateSplit(gameLog, stat, mateId) : null;
  if (teammateOut && split) {
    kinds.push([
      {
        id: "teammate-out",
        tone: split.swing.tone,
        subject: `Without ${lastName(teammateOut.playerName)}`,
        figure: formatSigned(split.swing.change),
        text: `${formatAverage(split.without)} ${statLabel} in ${split.withoutGames} games without him · ${formatAverage(split.together)} in ${split.togetherGames} with`,
        href: null,
        targets: [standOutTargets.hero],
      },
    ]);
  }

  // Similar players are compared on their points line, whatever market is on screen.
  const comps = summarizeComps(research.similar).hitRate;
  const compsTone = hitRateTone(comps.hits, comps.total, MIN_COMPS_SAMPLE);
  if (shows.similar && compsTone) {
    kinds.push([
      {
        id: "similar",
        tone: compsTone,
        subject: `Similar ${POSITION_GROUP_NAMES[player.positionGroup]}`,
        figure: formatPercent(comps.hits / comps.total),
        text: `Over their points line in ${comps.hits} of ${comps.total} games vs ${opponent.abbr}`,
        href: null,
        targets: [standOutTargets.similar],
      },
    ]);
  }

  if (upcoming.restDays === 0) {
    kinds.push([
      {
        id: "rest",
        tone: "bad",
        subject: "Back-to-back",
        figure: "B2B",
        text: `Second night in a row · ${upcoming.isHome ? "at home" : "on the road"}`,
        href: null,
        targets: [standOutTargets.hero],
      },
    ]);
  }

  return pickStandOuts(kinds);
}

/** The findings for the market a Players address charts. A custom line has none. */
export function addressedStandOuts(
  research: PlayerResearch,
  query: { stat?: string | string[] | null; cat?: string | string[] | null; window?: string | string[] | null },
  offered: readonly StatId[],
  featured: StatId | null,
): StandOut[] {
  const one = (value: string | string[] | null | undefined) => (typeof value === "string" ? value : null);
  const stat = chartStat({ stat: one(query.stat), cat: one(query.cat) }, offeredChartStats(research, offered), featured);
  const window = chartWindow(PROP_WINDOWS.find((entry) => entry === query.window), research.gameLog, research.priorLog, research.olderLog);
  return playerMarketStandOuts({ research, stat, window }, STUDIO_PLAYER_SHOWS);
}
