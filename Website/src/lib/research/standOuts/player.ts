import type { PlayerResearch } from "@/data/types";
import { formatAverage, formatOrdinal, formatPercent, formatSigned, lastName } from "@/lib/format";
import type { FilterCatalogItem, FilterId } from "../filters";
import { gradeTone, isTopGrade } from "../grades";
import { isSoftMatchup, isToughMatchup } from "../matchup";
import type { SampleWindow } from "../sample";
import { summarizeComps } from "../similar";
import { classicSplitName } from "../splitLabels";
import { STAT_FAMILIES, formatPropLine, getStatValue, hasAverage } from "../stats";
import { POSITION_GROUP_NAMES } from "../studio/breakdownLabels";
import type { ResearchView } from "../view";
import { recentForm, teammateSplit } from "./signals";
import { splitStandOuts } from "./splits";
import { hitRateTone, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";
import { overRecord, samplePhrase } from "./wording";

/**
 * The games on screen can be few once filters are on, so the bar is lower
 * here than on the boards: three results are enough to say something.
 */
export const MIN_ON_SCREEN_SAMPLE = 3;

/**
 * Matchup filters that a row in the zone, shot type or play type breakdown
 * already covers. The split finding points at that row, so the filter is not
 * called out a second time.
 */
export const SPLIT_COVERED_FILTERS: ReadonlySet<FilterId> = new Set<FilterId>([
  "zone_atb3",
  "zone_ra",
  "zone_paint",
  "zone_c3",
  "shot_pullup",
  "shot_cs",
  "def_iso",
  "def_trans",
]);

interface PlayerStandOutInput {
  research: PlayerResearch;
  /** What the page is showing: the stat, with the sample and filters already applied. */
  view: ResearchView;
  sample: SampleWindow;
  /** How many filters are on, so the hit-rate finding can say what it covers. */
  filterCount: number;
  /** The filter catalog, which carries tonight's opponent rank and a label for every matchup metric. */
  catalog: readonly FilterCatalogItem[];
}

/**
 * The player page, for the stat, sample and filters on screen: the hit rate
 * of the games shown, the prop's grade, the softest and toughest parts of
 * tonight's matchup, the zones, shot types and play types he leans on against
 * a soft or tough defense, recent form, the schedule, the split without a
 * teammate who is out, and how similar players fared against this opponent.
 */
export function playerStandOuts({ research, view, sample, filterCount, catalog }: PlayerStandOutInput): StandOut[] {
  const { player, gameLog, opponent, upcoming, teammateOut } = research;
  const { stat, prop, hitRate } = view;
  const statLabel = STAT_FAMILIES[stat].shortLabel;
  const values = gameLog.map((game) => getStatValue(game, stat));
  const kinds: StandOut[][] = [];

  // The games the chart's sentence counts, with the filters on screen.
  const phrase = samplePhrase(sample, view.sampleSize);
  const filtersOn = filterCount > 0 ? ` · ${filterCount} ${filterCount === 1 ? "filter" : "filters"}` : "";
  const record = prop
    ? (hitRate.total > 0 ? overRecord(prop.line, stat, hitRate.hits, hitRate.total, phrase) : `Over ${formatPropLine(prop.line, stat)} · no games ${phrase}`) + filtersOn
    : "";

  // No matching games means nothing to say, never 0%.
  const rateTone = hitRateTone(hitRate.hits, hitRate.total, MIN_ON_SCREEN_SAMPLE);
  if (prop && rateTone && hitRate.rate !== null) {
    kinds.push([
      { id: "hit-rate", tone: rateTone, subject: "Prop hit rate", figure: formatPercent(hitRate.rate), text: record, href: null, targets: [standOutTargets.hitRate, standOutTargets.chart] },
    ]);
  }

  // The grade is data. It is only sorted into good or bad here.
  if (prop && (isTopGrade(prop.grade) || gradeTone(prop.grade) === "bad")) {
    kinds.push([
      { id: "grade", tone: isTopGrade(prop.grade) ? "good" : "bad", subject: "Prop grade", figure: prop.grade, text: record, href: null, targets: [standOutTargets.prop, standOutTargets.chart] },
    ]);
  }

  // Tonight's opponent, metric by metric: the softest spots first, then the toughest.
  const ranked = catalog.flatMap((item) =>
    item.oppRank === null || SPLIT_COVERED_FILTERS.has(item.id) ? [] : [{ item, rank: item.oppRank }],
  );
  const matchup = (tone: "good" | "bad") =>
    ranked
      .filter(({ rank }) => (tone === "good" ? isSoftMatchup(rank) : isToughMatchup(rank)))
      .sort((a, b) => (tone === "good" ? b.rank - a.rank : a.rank - b.rank))
      .map(
        ({ item, rank }): StandOut => ({
          id: `opp:${item.id}`,
          tone,
          subject: item.name,
          figure: `#${rank}`,
          text: `${opponent.abbr} ranks ${formatOrdinal(rank)} · ${tone === "good" ? "soft" : "tough"} matchup tonight`,
          href: null,
          // Each of these ranks is a filter, and the filter drawer shows the rank beside it.
          targets: [standOutTargets.filter(item.id), standOutTargets.filtersButton],
        }),
      );
  kinds.push([...matchup("good"), ...matchup("bad")]);

  // The season's zones, shot types and play types against tonight's defense. Each opens its tab below the chart.
  kinds.push(splitStandOuts(research, stat, classicSplitName));

  // Recent form: the last five against the whole season.
  const form = hasAverage(stat) ? recentForm(values) : null;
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

  if (upcoming.restDays === 0) {
    kinds.push([
      {
        id: "rest",
        tone: "bad",
        subject: "Back-to-back",
        figure: "B2B",
        text: `Second night in a row · ${upcoming.isHome ? "at home" : "on the road"}`,
        href: null,
        targets: [standOutTargets.tonight, standOutTargets.chart],
      },
    ]);
  }

  // A teammate ruled out tonight: how the player has done in the games that teammate missed.
  const split = teammateOut && hasAverage(stat) ? teammateSplit(gameLog, stat, teammateOut.id) : null;
  if (teammateOut && split) {
    kinds.push([
      {
        id: "teammate-out",
        tone: split.swing.tone,
        subject: `Without ${lastName(teammateOut.playerName)}`,
        figure: formatSigned(split.swing.change),
        text: `${formatAverage(split.without)} ${statLabel} in ${split.withoutGames} games without him · ${formatAverage(split.together)} in ${split.togetherGames} with`,
        href: null,
        // "Without" is a filter too: the drawer shows how many games it covers.
        targets: [standOutTargets.filter("without"), standOutTargets.filtersButton],
      },
    ]);
  }

  // Similar players are compared on their points line, whatever stat is on screen.
  const comps = summarizeComps(research.similar).hitRate;
  const compsTone = hitRateTone(comps.hits, comps.total, MIN_ON_SCREEN_SAMPLE);
  if (compsTone) {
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

  return pickStandOuts(kinds);
}
