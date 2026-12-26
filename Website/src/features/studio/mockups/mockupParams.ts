"use client";

import { useEffect } from "react";
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import type { ComparisonWindow, MatchupSample } from "@/data/types";
import { COMPARISON_WINDOWS } from "@/lib/research/matchup";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import type { ComparisonView } from "@/lib/research/studio/teamLines";
import { MOCKUP_GROUPS, MOCKUP_WIDGET_IDS, mockupWidgetIn, widgetsIn, type MockupGroup, type MockupWidgetId } from "./catalog";

const groupParser = parseAsStringLiteral(MOCKUP_GROUPS).withDefault("pregame").withOptions({ history: "replace" });
const widgetParser = parseAsStringLiteral(MOCKUP_WIDGET_IDS).withOptions({ history: "replace" });
const playerParser = parseAsString.withOptions({ history: "replace" });
/** Points stays out of the address. */
const distParser = parseAsStringLiteral(["reb", "ast", "fg3", "fga"] as const).withOptions({ history: "replace" });
/** The last play stays out of the address. */
const playParser = parseAsInteger.withOptions({ history: "replace" });
/** Him stays out of the address. */
const shotsParser = parseAsStringLiteral(["both", "away", "home", "makes"] as const).withOptions({ history: "replace" });
/** All shots stay out of the address. */
const resultParser = parseAsStringLiteral(["makes", "misses"] as const).withOptions({ history: "replace" });
/** Radar stays out of the address. */
const compareParser = parseAsStringLiteral(["lines"] as const).withOptions({ history: "replace" });
/** The away offense first stays out of the address. */
const attackParser = parseAsStringLiteral(["home"] as const).withOptions({ history: "replace" });
/** The season stays out of the address. */
const teamParser = parseAsStringLiteral(COMPARISON_WINDOWS.filter((window) => window !== "season")).withOptions({ history: "replace" });
/** This season stays out of the address. */
const windowParser = parseAsStringLiteral(MATCHUP_SAMPLES).withOptions({ history: "replace" });
/** The selected player's club stays out of the address. */
const boxParser = parseAsStringLiteral(["other"] as const).withOptions({ history: "replace" });
/** The selected player's club stays out of the address. */
const fiveParser = parseAsStringLiteral(["other"] as const).withOptions({ history: "replace" });

export type MockupDist = "pts" | "reb" | "ast" | "fg3" | "fga";
export type MockupShots = "him" | "both" | "away" | "home";
export type MockupShotResult = "all" | "makes" | "misses";

/**
 * The group, the widget, the player, the counting stat, the playhead, the shot view, the box score's club, the starting five's club, Team comparison's view, offense and sample, and Lineups' sample.
 * Pregame, a group's first widget, the first player, points, the last play, Him, his club (box score and starting five), Radar, the away offense, and the season stay out of the URL.
 */
export function useMockupView(nbaIds: readonly string[], collegeIds: readonly string[] = []) {
  const [view, setView] = useQueryStates(
    {
      group: groupParser,
      widget: widgetParser,
      player: playerParser,
      dist: distParser,
      play: playParser,
      shots: shotsParser,
      result: resultParser,
      box: boxParser,
      five: fiveParser,
      compare: compareParser,
      attack: attackParser,
      team: teamParser,
      window: windowParser,
    },
    { history: "replace" },
  );
  const group = view.group;
  const castIds = group === "college" ? collegeIds : nbaIds;
  const widget = mockupWidgetIn(group, view.widget);
  const playerId = view.player !== null && castIds.includes(view.player) ? view.player : (castIds[0] ?? "");
  const dist: MockupDist = view.dist ?? "pts";
  const shots: MockupShots = view.shots === "makes" || view.shots === null ? (view.shots === "makes" ? "both" : "him") : view.shots;
  const result: MockupShotResult = view.shots === "makes" ? "makes" : (view.result ?? "all");
  const compare: ComparisonView = view.compare ?? "radar";
  const attack: "away" | "home" = view.attack ?? "away";
  const team: ComparisonWindow = view.team ?? "season";
  const window: MatchupSample = view.window ?? "season";
  useEffect(() => {
    if (view.player !== null && !castIds.includes(view.player)) void setView({ player: null });
  }, [view.player, castIds, setView]);
  const selectGroup = (next: MockupGroup) => {
    void setView({ group: next === "pregame" ? null : next, widget: null, play: null, shots: null, result: null, box: null, five: null });
  };
  const selectWidget = (id: MockupWidgetId) => {
    const first = widgetsIn(group)[0]?.id;
    void setView({ widget: id === first ? null : id, play: null, shots: null, result: null, box: null, five: null });
  };
  const selectPlayer = (id: string) => {
    void setView({ player: id === castIds[0] ? null : id, play: null, shots: null, result: null, box: null, five: null });
  };
  const selectBox = (other: boolean) => {
    void setView({ box: other ? "other" : null });
  };
  const selectFive = (other: boolean) => {
    void setView({ five: other ? "other" : null });
  };
  const selectDist = (next: MockupDist) => {
    void setView({ dist: next === "pts" ? null : next });
  };
  const selectPlay = (order: number | null) => {
    void setView({ play: order });
  };
  const selectShots = (next: MockupShots) => {
    void setView({
      shots: next === "him" ? null : next,
      result: view.shots === "makes" ? "makes" : view.result,
    });
  };
  const selectResult = (next: MockupShotResult) => {
    void setView({ result: next === "all" ? null : next, shots: view.shots === "makes" ? "both" : view.shots });
  };
  const selectCompare = (next: ComparisonView) => {
    void setView({ compare: next === "radar" ? null : next });
  };
  const selectAttack = (next: "away" | "home") => {
    void setView({ attack: next === "away" ? null : next });
  };
  const selectTeam = (next: ComparisonWindow) => {
    void setView({ team: next === "season" ? null : next });
  };
  const selectWindow = (next: MatchupSample) => {
    void setView({ window: next === "season" ? null : next });
  };
  return {
    group,
    widget,
    playerId,
    dist,
    play: view.play,
    shots,
    result,
    /** True when the box score shows the other club. */
    boxOther: view.box === "other",
    /** True when College Lineups shows the other club's five. */
    fiveOther: view.five === "other",
    compare,
    attack,
    team,
    window,
    selectGroup,
    selectWidget,
    selectPlayer,
    selectDist,
    selectPlay,
    selectShots,
    selectResult,
    selectBox,
    selectFive,
    selectCompare,
    selectAttack,
    selectTeam,
    selectWindow,
  };
}
