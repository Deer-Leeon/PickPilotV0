"use client";

import { AnchoredPopover } from "@/components/ui/AnchoredPopover";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { useHintPopover } from "@/components/ui/useHintPopover";
import type { InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { shortName } from "@/lib/format";
import { rankRuledOut } from "@/lib/research/availability";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

const CHIP = "rounded bg-bad/15 px-1.5 py-0.5 text-caption font-medium text-bad-fg";

/** "J. Hart out". The stand-out for this player lights this chip. */
function OutChip({ entry }: { entry: InjuryReportEntry }) {
  return (
    <span {...flashKey(standOutTargets.injury(entry.id))} className={CHIP}>
      {shortName(entry.playerName)} out
    </span>
  );
}

/** The other players ruled out. Hover or a tap opens them under the count. */
function MoreOut({ entries }: { entries: readonly InjuryReportEntry[] }) {
  const { trigger, bubble } = useHintPopover();
  const touch = touchClass(usePhoneLook(), "max-sm:tap-target");
  const count = entries.length;
  const label = `${count} other ${count === 1 ? "player" : "players"} out`;

  return (
    <>
      <button
        {...trigger}
        aria-label={label}
        // The games card ignores the pointer and lays a link over the row, so this button takes the tap itself.
        className={cn(
          CHIP,
          "relative z-10 cursor-pointer tabular-nums outline-none pointer-events-auto focus-visible:ring-2 focus-visible:ring-accent",
          touch,
        )}
      >
        +{count}
      </button>
      <AnchoredPopover
        {...bubble}
        side="bottom"
        align="start"
        label={label}
        caret
        className="flex flex-col items-start gap-1 px-2 py-2"
      >
        {entries.map((entry) => (
          <OutChip key={entry.id} entry={entry} />
        ))}
      </AnchoredPopover>
    </>
  );
}

/** The ruled-out player with the most minutes, and a count of the rest. Nothing when no one is out. */
export function RuledOutChips({ injuries }: { injuries: readonly InjuryReportEntry[] }) {
  const [lead, ...rest] = rankRuledOut(injuries);
  if (!lead) return null;
  return (
    <>
      <OutChip entry={lead} />
      {rest.length > 0 ? <MoreOut entries={rest} /> : null}
    </>
  );
}
