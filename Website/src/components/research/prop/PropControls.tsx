"use client";

import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";
import { ChevronDownIcon } from "@/components/shell/icons";
import { GradeBadge } from "@/components/ui/Badge";
import { Term } from "@/components/ui/Term";
import type { PlayerGameLogEntry, PlayerProp, StatId } from "@/data/types";
import { explainGrade, explainStat } from "@/lib/glossary";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { pickLabel, worded } from "@/lib/research/propWording";
import { PropSides, type PriceLook } from "./PropSides";
import { StatTabs } from "./StatTabs";

interface PropControlsProps {
  look: PriceLook;
  league: string;
  playerId: string;
  playerName: string;
  matchup: string;
  props: readonly PlayerProp[];
  prop: PlayerProp | null;
  /** Replaces the tabs of posted markets. */
  tabs?: ReactNode;
  /** Stands in for the line and prices when none is posted. */
  custom?: ReactNode;
  log: readonly PlayerGameLogEntry[];
  onStat: (stat: StatId) => void;
  marketsId: string;
  marketsToggle: Ref<HTMLInputElement>;
  onToggleMarkets: (open: boolean) => void;
}

/**
 * The market tabs, then the line and its grade, its prices, and the control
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
  marketsId,
  marketsToggle,
  onToggleMarkets,
  tabs,
  custom,
}: PropControlsProps) {
  return (
    <div className="px-5 pt-4">
      {tabs ?? (prop ? <StatTabs props={props} value={prop.stat} onChange={onStat} /> : null)}
      <div className="flex flex-col gap-4 py-4 @2xl:flex-row @2xl:flex-wrap @2xl:items-center @2xl:justify-between @2xl:gap-x-5">
        <div {...flashKey(standOutTargets.prop)} className="flex flex-col gap-3 @md:flex-row @md:flex-wrap @md:items-center @md:gap-2">
          {prop ? (
          <>
              <div className="flex items-center gap-2">
                <p className="mr-1 text-name font-semibold whitespace-nowrap text-fg tabular-nums">
                  {pickLabel(worded(prop))}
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
          </>
          ) : (
            custom
          )}
        </div>
        {props.length === 0 ? null : (
          <div className="flex flex-wrap items-center justify-end gap-x-1.5 gap-y-2">
            <label
              className={cn(
                "relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-raised px-3 py-1.5 text-label font-semibold whitespace-nowrap text-fg-soft transition-colors",
                "hover:bg-active hover:text-fg active:bg-active",
                "has-[:checked]:!bg-selected has-[:checked]:!text-selected-fg",
                "max-sm:h-11",
              )}
            >
              <input
                ref={marketsToggle}
                type="checkbox"
                data-markets-open=""
                aria-label="All markets"
                aria-controls={marketsId}
                onChange={(event) => onToggleMarkets(event.target.checked)}
                className="absolute inset-0 cursor-pointer appearance-none"
              />
              <span className="pointer-events-none">All markets ({props.length})</span>
              <ChevronDownIcon data-markets-chevron className="pointer-events-none size-3.5" />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
