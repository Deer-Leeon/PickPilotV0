"use client";

import type { Ref } from "react";
import { ChevronDownIcon } from "@/components/shell/icons";
import { GradeBadge } from "@/components/ui/Badge";
import { ButtonTabs } from "@/components/ui/Tabs";
import { Term } from "@/components/ui/Term";
import type { PlayerGameLogEntry, PlayerProp, StatId } from "@/data/types";
import { cn } from "@/lib/cn";
import { explainGrade, explainStat } from "@/lib/glossary";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { STAT_FAMILIES, availableStats } from "@/lib/research/stats";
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
  onStat: (stat: StatId) => void;
  marketsOpen: boolean;
  marketsId: string;
  marketsToggle: Ref<HTMLButtonElement>;
  onToggleMarkets: () => void;
}

/**
 * The market tabs, then the line and its grade, its prices, and the button
 * that opens every market. On a wide card they share one row; on a narrow one
 * each group takes its own line and never splits.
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
  onStat,
  marketsOpen,
  marketsId,
  marketsToggle,
  onToggleMarkets,
}: PropControlsProps) {
  const tabs = availableStats(props).map((stat) => ({ value: stat, label: STAT_FAMILIES[stat].label }));
  return (
    <div className="px-5 pt-4">
      <ButtonTabs label="Market" tabs={tabs} value={prop.stat} onChange={onStat} size="md" />
      <div className="flex flex-col gap-4 py-4 @2xl:flex-row @2xl:flex-wrap @2xl:items-center @2xl:justify-between @2xl:gap-x-5">
        <div {...flashKey(standOutTargets.prop)} className="flex flex-col gap-3 @md:flex-row @md:flex-wrap @md:items-center @md:gap-2">
          <div className="flex items-center gap-2">
            <p className="mr-1 text-name font-semibold whitespace-nowrap text-fg tabular-nums">
              Over {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
              <span className="sr-only">, {explainStat(prop.stat).definition}</span>
            </p>
            {prop.grade ? (
              <Term {...explainGrade(prop.grade)}>
                <GradeBadge grade={prop.grade} />
              </Term>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-2 @md:flex @md:items-center">
            <PropSides league={league} playerId={playerId} playerName={playerName} matchup={matchup} prop={prop} log={log} look={look} layout="inline" />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-x-1.5 gap-y-2">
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
