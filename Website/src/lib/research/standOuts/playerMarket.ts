import type { PlayerResearch, StatId } from "@/data/types";
import { formatAverage, formatOrdinal, formatPercent, formatSigned, lastName } from "@/lib/format";
import { gradeTone, isTopGrade } from "../grades";
import { SAMPLE_WINDOW_SIZE, type SampleWindow } from "../sample";
import { summarizeComps } from "../similar";
import { STAT_FAMILIES, formatPropLine, getStatValue, hasAverage } from "../stats";
import { POSITION_GROUP_NAMES, splitName } from "../studio/breakdownLabels";
import { logWindow } from "../logHeadline";
import { MIN_ON_SCREEN_SAMPLE } from "./player";
import { recentForm, teammateSplit } from "./signals";
import { defenseTone, splitStandOuts } from "./splits";
import { hitRateTone, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets, type SplitKind } from "./targets";
import { overRecord, samplePhrase } from "./wording";

/** What a player page draws, so its findings point only at things on screen. */
export interface PlayerPageShows {
  /** The breakdown rows the page lists. */
  splits: readonly SplitKind[];
  /** Whether it shows how similar players fared. */
  similar: boolean;
}

/** Studio Players lists zones, shot and play types, and similar players. */
export const STUDIO_PLAYER_SHOWS: PlayerPageShows = { splits: ["zone", "shot", "play"], similar: true };

/** Broadcast Players draws the zones on its Shot zones tab, and nothing about similar players. */
export const BROADCAST_PLAYER_SHOWS: PlayerPageShows = { splits: ["zone"], similar: false };

export interface PlayerMarketStandOutInput {
  research: PlayerResearch;
  /** The market on screen. A market he has not posted has nothing to say. */
  stat: StatId;
  window: SampleWindow;
}

/**
 * A player page in Studio or Broadcast, for the market and window on screen:
 * the hit rate the chart's headline states, the grade, tonight's defense
 * against his position and against the parts of his game that make the market,
 * recent form, the split without a teammate who is out, how similar players
 * fared, and the schedule. Only what the page `shows` is called out, and each
 * finding points at the spot that shows it.
 */
export function playerMarketStandOuts({ research, stat, window }: PlayerMarketStandOutInput, shows: PlayerPageShows): StandOut[] {
  const { player, opponent, gameLog, upcoming, teammateOut } = research;
  const prop = research.props.find((entry) => entry.stat === stat);
  if (!prop) return [];
  const statLabel = STAT_FAMILIES[stat].shortLabel;
  const values = gameLog.map((game) => getStatValue(game, stat));
  const summary = logWindow(values, prop.line, SAMPLE_WINDOW_SIZE[window]);
  const phrase = summary ? samplePhrase(window, summary.games) : samplePhrase(window);
  const record = summary && summary.total > 0 ? overRecord(prop.line, stat, summary.hits, summary.total, phrase) : `Over ${formatPropLine(prop.line, stat)} · no games ${phrase}`;
  const kinds: StandOut[][] = [];

  // The same games and the same count as the chart's headline. No decided games means nothing to say, never 0%.
  const rateTone = summary ? hitRateTone(summary.hits, summary.total) : null;
  if (summary && rateTone && summary.rate !== null) {
    kinds.push([
      { id: "hit-rate", tone: rateTone, subject: "Prop hit rate", figure: formatPercent(summary.rate), text: record, href: null, targets: [standOutTargets.hitRate, standOutTargets.chart] },
    ]);
  }

  // The grade is data. It is only sorted into good or bad here.
  if (isTopGrade(prop.grade) || gradeTone(prop.grade) === "bad") {
    kinds.push([
      { id: "grade", tone: isTopGrade(prop.grade) ? "good" : "bad", subject: "Prop grade", figure: prop.grade, text: record, href: null, targets: [standOutTargets.prop, standOutTargets.chart] },
    ]);
  }

  const dvp = upcoming.oppRanks.dvp;
  const dvpTone = Number.isFinite(dvp) ? defenseTone(dvp) : null;
  kinds.push([
    ...(dvpTone
      ? [
          {
            id: "defense",
            tone: dvpTone,
            subject: `${opponent.abbr} vs ${player.matchupPosition}`,
            figure: `#${dvp}`,
            text: `Ranks ${formatOrdinal(dvp)} defending his position · ${dvpTone === "good" ? "soft" : "tough"} matchup tonight`,
            href: null,
            targets: [standOutTargets.defense, standOutTargets.hero],
          } satisfies StandOut,
        ]
      : []),
    ...splitStandOuts(research, stat, splitName, shows.splits),
  ]);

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
        targets: [standOutTargets.teammate, standOutTargets.hero],
      },
    ]);
  }

  // Similar players are compared on their points line, whatever market is on screen.
  const comps = summarizeComps(research.similar).hitRate;
  const compsTone = hitRateTone(comps.hits, comps.total, MIN_ON_SCREEN_SAMPLE);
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
        targets: [standOutTargets.rest, standOutTargets.hero],
      },
    ]);
  }

  return pickStandOuts(kinds);
}
