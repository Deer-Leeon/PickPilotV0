"use client";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { FigureLine } from "@/components/ui/FigureLine";
import { InsetRow } from "@/components/ui/InsetRow";
import type { ProfileScope, ShotTypeSplit } from "@/data/types";
import { cn } from "@/lib/cn";
import { isSoftMatchup } from "@/lib/research/matchup";
import { SHOT_TYPE_LABELS } from "@/lib/research/splitLabels";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { ScopeToggle } from "./ScopeToggle";
import { useProfileScope } from "./useProfileScope";

interface ShotTypesProps {
  shotTypes: Record<ProfileScope, ShotTypeSplit[]>;
  playerLastName: string;
  opponentAbbr: string;
}

const SEGMENT_SHADES = ["bg-good", "bg-good-fg", "bg-good-pale/80"];

/** How the player's shots split by type, with tonight's opponent's rank against each. */
export function ShotTypes({ shotTypes, playerLastName, opponentAbbr }: ShotTypesProps) {
  const [scope, setScope] = useProfileScope("shot");
  const splits = shotTypes[scope];

  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-body font-bold text-fg">Shot type breakdown</h3>
          <p className="text-caption text-fg-muted">
            {playerLastName} shot profile vs. {opponentAbbr} defense rank
          </p>
        </div>
        <ScopeToggle label="Shot type sample" value={scope} onChange={setScope} />
      </div>

      <div className="space-y-1.5">
        <div aria-hidden="true" className="flex h-3 gap-1 overflow-hidden rounded-full">
          {splits.map((split, index) => (
            <div key={split.type} style={{ width: `${split.share}%` }} className={cn("rounded-full", SEGMENT_SHADES[index % SEGMENT_SHADES.length])} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 px-0.5 font-mono text-caption text-fg-muted">
          {splits.map((split) => (
            <span key={split.type}>
              {SHOT_TYPE_LABELS[split.type].short} <strong className="text-fg">{split.share}%</strong>
            </span>
          ))}
        </div>
      </div>

      <ul className="space-y-2.5">
        {splits.map((split) => {
          const soft = isSoftMatchup(split.oppRank);
          return (
            <InsetRow key={split.type} {...flashKey(standOutTargets.split("shot", split.type))}>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={cn("size-2 shrink-0 rounded-full", soft ? "bg-good-fg" : "bg-bad-fg")} />
                  <span className="min-w-0 wrap-break-word text-label font-bold text-fg">{SHOT_TYPE_LABELS[split.type].name}</span>
                </div>
                <div className="mt-1 pl-4 font-mono text-caption text-fg-muted">
                  <FigureLine
                    figures={[
                      <span key="ppg" className="text-fg-soft">
                        {split.ppg.toFixed(1)} PPG
                      </span>,
                      `${split.fga.toFixed(1)} FGA`,
                      <span key="efficiency" className="text-good-fg">
                        {split.efficiencyPct.toFixed(1)}% {split.efficiencyLabel}
                      </span>,
                    ]}
                  />
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 font-mono">
                <div className="text-right">
                  <div className="text-label font-bold text-fg">{split.share}%</div>
                  <div className="text-caption text-fg-subtle">Share</div>
                </div>
                <Badge tone={soft ? "good" : "bad"} className="rounded-lg px-2.5 py-1.5 text-caption font-bold">
                  {opponentAbbr} #{split.oppRank}
                </Badge>
              </div>
            </InsetRow>
          );
        })}
      </ul>
    </Card>
  );
}
