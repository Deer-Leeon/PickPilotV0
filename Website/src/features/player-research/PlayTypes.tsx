"use client";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { InsetRow } from "@/components/ui/InsetRow";
import { Term } from "@/components/ui/Term";
import type { PlayTypeSplit, ProfileScope } from "@/data/types";
import { cn } from "@/lib/cn";
import { explain } from "@/lib/glossary";
import { isSoftMatchup } from "@/lib/research/matchup";
import { PLAY_TYPE_LABELS } from "@/lib/research/splitLabels";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { ScopeToggle } from "./ScopeToggle";
import { useProfileScope } from "./useProfileScope";

interface PlayTypesProps {
  playTypes: Record<ProfileScope, PlayTypeSplit[]>;
  opponentAbbr: string;
}

/** How the player's possessions split by play type, with tonight's opponent's rank against each. */
export function PlayTypes({ playTypes, opponentAbbr }: PlayTypesProps) {
  const [scope, setScope] = useProfileScope("play");
  const splits = [...playTypes[scope]].sort((a, b) => b.share - a.share);

  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-body font-bold text-fg">Play types</h3>
          <p className="text-caption text-fg-muted">Offensive play frequency vs. {opponentAbbr} defense rank</p>
        </div>
        <ScopeToggle label="Play type sample" value={scope} onChange={setScope} />
      </div>

      <ul className="space-y-2">
        {splits.map((split) => {
          const soft = isSoftMatchup(split.oppRank);
          return (
            <InsetRow key={split.type} layout="stack" density="regular" {...flashKey(standOutTargets.split("play", split.type))}>
              <div className="flex items-center justify-between gap-2 text-label">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 wrap-break-word font-semibold text-fg">{PLAY_TYPE_LABELS[split.type]}</span>
                  <span className="shrink-0 font-mono text-caption text-fg-muted">
                    {split.ppg.toFixed(1)} PPG
                    <span className="hidden sm:inline">
                      {" "}
                      · {split.ppp.toFixed(2)} <Term {...explain("PPP")} />
                    </span>
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2.5 font-mono">
                  <span className="font-bold text-fg">{split.share}%</span>
                  <Badge tone={soft ? "good" : "bad"} className="w-16 font-bold">
                    {opponentAbbr} #{split.oppRank}
                  </Badge>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
                <div className={cn("h-full rounded-full", soft ? "bg-good" : "bg-bad")} style={{ width: `${Math.min(100, split.share * 2.6)}%` }} />
              </div>
            </InsetRow>
          );
        })}
      </ul>
    </Card>
  );
}
