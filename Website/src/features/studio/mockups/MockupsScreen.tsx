"use client";

import { useMemo, useRef } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import type { MockupCastPlayer } from "@/lib/research/studio/mockupCast";
import type { MockupRest } from "@/lib/research/studio/teamRest";
import type { MockupLastFive } from "@/lib/research/studio/mockupLastFive";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import type { MockupComparison } from "@/lib/research/studio/mockupComparison";
import type { MockupInjuries } from "@/lib/research/studio/mockupInjuries";
import type { MockupLineups } from "@/lib/research/studio/mockupLineups";
import type { MockupOdds } from "@/lib/research/studio/mockupOdds";
import type { MockupStandings } from "@/lib/research/studio/mockupStandings";
import type { MockupWin } from "@/lib/research/studio/mockupWin";
import type { MockupBench } from "@/lib/research/studio/mockupBench";
import type { MockupTop25 } from "@/lib/research/studio/mockupTop25";
import type { MockupSplits } from "@/lib/research/studio/mockupSplits";
import type { MockupCbbLineups } from "@/lib/research/studio/collegeLineups";
import type { MockupUsage } from "@/lib/research/studio/mockupUsage";
import type { MockupNight } from "@/lib/research/studio/mockupNight";
import { mockupPreview } from "@/lib/research/studio/mockupPreview";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { MOCKUP_GROUPS, MOCKUP_GROUP_LABELS, MOCKUP_WAITING, MOCKUP_WIDGET_TITLES, mockupIsDrawn, widgetsIn } from "./catalog";
import { MockupDrawing, mockupIsHalf } from "./drawn";
import { useMockupView } from "./mockupParams";
import { MockupPlayerStrip } from "./MockupPlayerStrip";
import { MockupWaiting } from "./MockupWaiting";
import { useMockupRows } from "./useMockupRows";
import { DIST_OPTIONS } from "./widgets/ScoringShareMock";
import { card, pageTitle, sectionTitle } from "../shared/styles";

const SLUG = /^[a-z0-9-]+$/;

export interface MockupCollegeBoard {
  cast: readonly MockupCastPlayer[];
  rest: readonly MockupRest[];
  lines: readonly MockupWin[];
  lastFive: readonly MockupLastFive[];
  standings: readonly MockupStandings[];
  odds: readonly MockupOdds[];
  live: readonly MockupLive[];
  bench: readonly MockupBench[];
  top25: readonly MockupTop25[];
  splits: readonly MockupSplits[];
  startingFive: readonly MockupCbbLineups[];
  usage: readonly MockupUsage[];
}

/** Shows the sheet whose radio is checked. Ids are slugs, so the selector stays a selector. */
function sheetCss(ids: readonly string[]): string {
  const safe = ids.filter((id) => SLUG.test(id));
  const show = safe
    .map((id) => `[data-mockup-page]:has(input[name="mockup-player"][value="${id}"]:checked) [data-mockup-sheet="${id}"]{display:block}`)
    .join("");
  const first = safe[0];
  const fallback = first ? `[data-mockup-page]:not(:has(input[name="mockup-player"]:checked)) [data-mockup-sheet="${first}"]{display:block}` : "";
  return `${show}${fallback}`;
}

/** The local gallery. College switches the strip to the college cast. */
export function MockupsScreen({
  cast,
  rest,
  lines,
  lastFive,
  standings,
  odds,
  comparison,
  injuries,
  lineups,
  live,
  nights,
  college,
  league,
  seasonLabel,
  seasonShortLabel,
}: {
  cast: readonly MockupCastPlayer[];
  rest: readonly MockupRest[];
  lines: readonly MockupWin[];
  lastFive: readonly MockupLastFive[];
  standings: readonly MockupStandings[];
  odds: readonly MockupOdds[];
  comparison: readonly MockupComparison[];
  injuries: readonly MockupInjuries[];
  lineups: readonly MockupLineups[];
  live: readonly MockupLive[];
  nights: readonly MockupNight[];
  college: MockupCollegeBoard;
  league: string;
  seasonLabel: string;
  seasonShortLabel: string;
}) {
  const nbaIds = useMemo(() => cast.map((player) => player.id), [cast]);
  const collegeIds = useMemo(() => college.cast.map((player) => player.id), [college.cast]);
  const view = useMockupView(nbaIds, collegeIds);
  const { group, widget, playerId, dist, selectGroup, selectWidget, selectPlayer, selectDist } = view;
  const compareState = { view: view.compare, attack: view.attack, window: view.team, onView: view.selectCompare, onAttack: view.selectAttack, onWindow: view.selectTeam };
  const liveState = { play: view.play, shots: view.shots, result: view.result, boxOther: view.boxOther, onPlay: view.selectPlay, onShots: view.selectShots, onResult: view.selectResult, onBoxOther: view.selectBox };
  const fiveState = { other: view.fiveOther, onOther: view.selectFive };
  const board = group === "college" ? college : { cast, rest, lines, lastFive, standings, odds, live, bench: [], top25: [], splits: [], startingFive: [], usage: [] };
  const castIds = board.cast.map((player) => player.id);
  const rows = useMockupRows({
    rest: board.rest,
    lines: board.lines,
    lastFive: board.lastFive,
    standings: board.standings,
    odds: board.odds,
    comparison,
    injuries,
    lineups,
    live: board.live,
    bench: board.bench,
    top25: board.top25,
    splits: board.splits,
    startingFive: board.startingFive,
    usage: board.usage,
    nights: group === "college" ? [] : nights,
  });
  const page = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  const widgets = widgetsIn(group);
  const share = widget.id === "share";
  const drawn = mockupIsDrawn(widget.id);
  const half = mockupIsHalf(widget.id, group);
  const title = MOCKUP_WIDGET_TITLES[widget.id];
  return (
    <div ref={page} data-page-scroller data-mockup-page className="min-h-0 flex-1 overflow-y-auto">
      <style href="mockup-sheets">{sheetCss(castIds)}</style>
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-6">
        <div>
          <h1 className={pageTitle}>Mockups</h1>
          <p className="mt-1 text-body text-fg-muted">One player at a time, from the saved season. A tab waiting for data says what it needs.</p>
        </div>
        <MockupPlayerStrip cast={board.cast} playerId={playerId} onSelect={selectPlayer} />
        <SegmentedControl
          label="Mockup group"
          font="sans"
          value={group}
          onChange={selectGroup}
          options={MOCKUP_GROUPS.map((id) => ({ value: id, label: MOCKUP_GROUP_LABELS[id] }))}
        />
        <SideScroller resetKey={group}>
          <div role="group" aria-label="Widgets" className="flex w-max gap-2 pb-1">
            {widgets.map((entry) => {
              const selected = entry.id === widget.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectWidget(entry.id)}
                  className={cn(
                    "tap-target max-sm:min-h-11 shrink-0 rounded-full px-3 text-label font-medium whitespace-nowrap",
                    selected ? "bg-selected text-selected-fg" : "bg-raised text-fg-muted hover:text-fg active:bg-tint",
                  )}
                >
                  {entry.label}
                </button>
              );
            })}
          </div>
        </SideScroller>
        {!drawn ? <MockupWaiting label={widget.label} reason={MOCKUP_WAITING[widget.id]} /> : null}
        {drawn && board.cast.length > 0 && (
          <div
            data-sample-root={share ? "dist" : undefined}
            className={cn(card, "@container w-full p-5", half && "sm:w-[calc(50%+1.5rem)] xl:w-[calc(50%-9.25rem)]")}
          >
            {share && (
              <>
                <h2 className={sectionTitle}>Offensive distribution</h2>
                <div data-sample-controls className="mt-4">
                  <SideScroller>
                    <SegmentedControl label="Counting stat" font="sans" scope="dist" value={dist} onChange={selectDist} options={DIST_OPTIONS} />
                  </SideScroller>
                </div>
              </>
            )}
            {title ? <h2 className={sectionTitle}>{title}</h2> : null}
            {board.cast.map((player) => (
              <div key={player.id} data-mockup-sheet={player.id} className="min-w-0">
                <MockupDrawing
                  id={widget.id}
                  player={player}
                  seasonLabel={seasonLabel}
                  rest={rows.restByPlayer.get(player.id)}
                  line={rows.lineByPlayer.get(player.id)}
                  lastFive={rows.lastFiveByPlayer.get(player.id)}
                  standings={rows.standingsByPlayer.get(player.id)}
                  odds={rows.oddsByPlayer.get(player.id)}
                  comparison={rows.comparisonByPlayer.get(player.id)}
                  compareState={compareState}
                  injuries={rows.injuriesByPlayer.get(player.id)}
                  lineups={rows.lineupsByPlayer.get(player.id)}
                  sample={view.window}
                  seasonShortLabel={seasonShortLabel}
                  onSample={view.selectWindow}
                  live={rows.liveByPlayer.get(player.id)}
                  bench={rows.benchByPlayer.get(player.id)}
                  top25={rows.top25ByPlayer.get(player.id)}
                  splits={rows.splitsByPlayer.get(player.id)}
                  startingFive={rows.startingFiveByPlayer.get(player.id)}
                  fiveState={fiveState}
                  usage={rows.usageByPlayer.get(player.id)}
                  league={league}
                  night={rows.nightsByPlayer.get(player.id)}
                  preview={mockupPreview({
                    rest: rows.restByPlayer.get(player.id),
                    win: rows.lineByPlayer.get(player.id),
                    lastFive: rows.lastFiveByPlayer.get(player.id),
                    standings: rows.standingsByPlayer.get(player.id),
                    odds: rows.oddsByPlayer.get(player.id),
                    injuries: group === "college" ? undefined : rows.injuriesByPlayer.get(player.id),
                    splits: rows.splitsByPlayer.get(player.id),
                    schools: group === "college",
                  })}
                  liveState={liveState}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
