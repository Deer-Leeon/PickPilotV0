"use client";

import { Button } from "@/components/ui/Button";
import { Stepper } from "@/components/ui/Stepper";
import type { StatId } from "@/data/types";
import { explainStat } from "@/lib/glossary";
import { canStep, stepCustomLine } from "@/lib/research/customLine";
import { formatStatValue, isYesNo, STAT_FAMILIES } from "@/lib/research/stats";

/** The line on a stat nobody has posted. It has no prices and cannot go on the slip. */
export function CustomLineControl({ stat, line, start, onChange }: { stat: StatId; line: number; start: number; onChange: (line: number) => void }) {
  const { label, shortLabel } = STAT_FAMILIES[stat];
  const meaning = <span className="sr-only">, {explainStat(stat).definition}</span>;
  if (isYesNo(stat)) {
    return (
      <div data-custom-line="" className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-name font-semibold text-fg">
          {label}
          {meaning}
        </p>
        <p className="text-label text-fg-muted">No line posted</p>
      </div>
    );
  }
  return (
    <div data-custom-line="" className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p className="text-name font-semibold whitespace-nowrap text-fg">
        Custom line <span className="text-fg-muted">{shortLabel}</span>
        {meaning}
      </p>
      <Stepper label="Custom line" value={formatStatValue(line)} lower="Lower the line" raise="Raise the line" canLower={canStep(line, -1)} canRaise={canStep(line, 1)} onStep={(by) => onChange(stepCustomLine(line, by))} />
      <Button variant="ghost" aria-label={`Reset the line to ${formatStatValue(start)}`} disabled={line === start} onClick={() => onChange(start)} className="max-sm:h-11">
        Reset
      </Button>
    </div>
  );
}
