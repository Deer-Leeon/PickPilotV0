"use client";

import { cn } from "@/lib/cn";
import { chipOn, type FilterChip, type LogFilterChoice } from "@/lib/research/logFilters";
import { zoneShade } from "@/lib/research/zoneShade";
import { chipClass, picked } from "./FilterChips";

export interface TonightRanks {
  dvp: number | null;
  defRtg: number | null;
  pullUp: number | null;
  pace: number | null;
  fg3aAllow: number | null;
  ftaAllow: number | null;
  atb3: number | null;
  mid: number | null;
  paint: number | null;
  ra: number | null;
}

function tonightOf(id: string, ranks: TonightRanks | undefined): number | null {
  if (!ranks) return null;
  if (id === "dvp") return ranks.dvp;
  if (id === "defRtg") return ranks.defRtg;
  if (id === "pullUp") return ranks.pullUp;
  if (id === "pace") return ranks.pace;
  if (id === "fg3aAllow") return ranks.fg3aAllow;
  if (id === "ftaAllow") return ranks.ftaAllow;
  if (id === "atb3") return ranks.atb3;
  if (id === "mid") return ranks.mid;
  if (id === "paint") return ranks.paint;
  if (id === "ra") return ranks.ra;
  return null;
}

/** Ranking chips, each with tonight's opponent rank colored from tough to favorable. */
export function RankChips({
  chips,
  choice,
  tonightRanks,
  onToggle,
}: {
  chips: readonly FilterChip[];
  choice: LogFilterChoice;
  tonightRanks?: TonightRanks;
  onToggle: (id: string) => void;
}) {
  if (chips.length === 0) return <p className="text-body text-fg-muted">None of these show up in this sample.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((chip) => {
        const rank = tonightOf(chip.id, tonightRanks);
        const shade = rank !== null ? zoneShade(rank) : null;
        return (
          <label key={chip.id} className={cn(chipClass, picked)}>
            <input type="checkbox" data-chip={chip.id} defaultChecked={chipOn(choice.chips, chip.id)} onClick={() => onToggle(chip.id)} aria-label={chip.label} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">
              {chip.label}
              {rank !== null ? (
                <span className="ml-1 font-semibold tabular-nums" style={{ color: shade?.text }}>
                  #{rank}
                </span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}
