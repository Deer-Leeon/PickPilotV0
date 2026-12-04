import { Term } from "@/components/ui/Term";
import type { PlayerResearch } from "@/data/types";
import { explain } from "@/lib/glossary";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

/** Tonight's back-to-back and the opponent's rank defending his position, each only when the data has it. */
export function TonightChips({ research }: { research: PlayerResearch }) {
  const { player, opponent, upcoming } = research;
  const defenseRank = upcoming.oppRanks.dvp;
  return (
    <>
      {upcoming.restDays === 0 ? (
        <span {...flashKey(standOutTargets.rest)} className="rounded-full bg-bad/15 px-2.5 py-1 text-label font-medium text-bad-fg">
          Back-to-back
        </span>
      ) : null}
      {Number.isFinite(defenseRank) ? (
        <span {...flashKey(standOutTargets.defense)} className="rounded-full bg-tint px-2.5 py-1 text-label text-fg-soft tabular-nums">
          {opponent.abbr} #{defenseRank} <Term {...explain("DEF_VS_POS")}>Def vs {player.matchupPosition}</Term>
        </span>
      ) : null}
    </>
  );
}
