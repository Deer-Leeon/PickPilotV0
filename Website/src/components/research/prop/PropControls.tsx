"use client";

import type { Ref } from "react";
import { ChevronDownIcon } from "@/components/shell/icons";
import { GradeBadge } from "@/components/ui/Badge";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ButtonTabs } from "@/components/ui/Tabs";
import { Term } from "@/components/ui/Term";
import type { PlayerGameLogEntry, PlayerProp, StatId } from "@/data/types";
import { cn } from "@/lib/cn";
import { explain, explainGrade, explainStat } from "@/lib/glossary";
import { SAMPLE_LABELS, SAMPLE_WINDOWS, SAMPLE_WINDOW_SIZE, type SampleWindow } from "@/lib/research/sample";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { STAT_FAMILIES, getStatValue } from "@/lib/research/stats";
import { logWindow } from "@/lib/research/logHeadline";
import { availableStats } from "@/lib/research/view";
import { PropSides, type PriceLook } from "./PropSides";
interface PropControlsProps {
  look: PriceLook;
  league: string;
  playerId: string;
  playerName: string;
  matchup: string;
  props: readonly PlayerProp[];
  prop: PlayerProp;
  log: readonly PlayerGameLogEntry[];
  window: SampleWindow;
  onStat: (stat: StatId) => void;
  onWindow: (window: SampleWindow) => void;
  marketsOpen: boolean;
  marketsId: string;
  marketsToggle: Ref<HTMLButtonElement>;
  onToggleMarkets: () => void;
}

/**
 * The market tabs, then the line and its grade, its prices, the window and the
 * button that opens every market. On a wide card they share one row; on a
 * narrow one each group takes its own line and never splits.
 */
export function PropControls({
  look,
  league,
  playerId,
  playerName,
  matchup,
  props,
  prop,
  log,
  window,
  onStat,
  onWindow,
  marketsOpen,
  marketsId,
  marketsToggle,
  onToggleMarkets,
}: PropControlsProps) {
  const tabs = availableStats(props).map((stat) => ({ value: stat, label: STAT_FAMILIES[stat].label }));
  const values = log.map((game) => getStatValue(game, prop.stat));
  const windows = SAMPLE_WINDOWS.filter((item) => logWindow(values, prop.line, SAMPLE_WINDOW_SIZE[item]) !== null).map((item) => ({
    value: item,
    label: SAMPLE_LABELS[item],
  }));
  return (
    <div className="px-4 pt-2">
      <ButtonTabs label="Market" tabs={tabs} value={prop.stat} onChange={onStat} size="md" />
      <div className="flex flex-col gap-3 py-3 @2xl:flex-row @2xl:flex-wrap @2xl:items-center @2xl:justify-between @2xl:gap-x-4">
        <div {...flashKey(standOutTargets.prop)} className="flex flex-col gap-3 @md:flex-row @md:flex-wrap @md:items-center @md:gap-2">
          <div className="flex items-center gap-2">
            <p className="mr-1 text-name font-semibold whitespace-nowrap text-fg tabular-nums">
              Over {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
              <span className="sr-only">, {explainStat(prop.stat).definition}</span>
            </p>
            <Term {...explainGrade(prop.grade)}>
              <GradeBadge grade={prop.grade} />
            </Term>
          </div>
          <div className="grid grid-cols-2 gap-2 @md:flex @md:items-center">
            <PropSides league={league} playerId={playerId} playerName={playerName} matchup={matchup} prop={prop} log={log} look={look} layout="inline" />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-2 @md:justify-start @md:gap-x-2">
          {windows.length > 0 ? (
            <div className="flex items-center gap-2">
              <span className="hidden text-caption font-medium text-fg-subtle @md:inline">
                <Term {...explain("SAMPLE")}>Sample</Term>
              </span>
              <SegmentedControl label="Sample window" options={windows} value={window} onChange={onWindow} font="sans" />
            </div>
          ) : null}
          <button
            ref={marketsToggle}
            type="button"
            aria-expanded={marketsOpen}
            aria-controls={marketsOpen ? marketsId : undefined}
            onClick={onToggleMarkets}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-label font-semibold whitespace-nowrap transition-colors",
              marketsOpen ? "bg-selected text-selected-fg" : "bg-raised text-fg-soft hover:bg-active hover:text-fg",
            )}
          >
            All markets ({props.length})
            <ChevronDownIcon className={cn("size-3.5 transition-transform", marketsOpen && "rotate-180")} />
          </button>
        </div>
      </div>
    </div>
  );
}
