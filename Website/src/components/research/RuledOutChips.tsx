import type { InjuryReportEntry } from "@/data/types";
import { shortName } from "@/lib/format";
import { ruledOut } from "@/lib/research/availability";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

/** A chip for each player ruled out, "J. Hart out". Each one is a stand-out's target. Nothing when no one is out. */
export function RuledOutChips({ injuries }: { injuries: readonly InjuryReportEntry[] }) {
  return ruledOut(injuries).map((entry) => (
    <span key={entry.id} {...flashKey(standOutTargets.injury(entry.id))} className="rounded bg-bad/15 px-1.5 py-0.5 text-caption font-medium text-bad-fg">
      {shortName(entry.playerName)} out
    </span>
  ));
}
