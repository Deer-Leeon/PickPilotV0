import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TonightChips } from "@/components/research/TonightChips";
import type { PlayerResearch } from "@/data/types";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

interface PropPlayerHeaderProps {
  player: BroadcastPropPlayer;
  tip: string | null;
  /** His research once loaded, for the back-to-back and defense chips. */
  research: PlayerResearch | null;
}

/** Who is on the chart: his full name, team and matchup, tip time, and the notes that change tonight's read. */
export function PropPlayerHeader({ player, tip, research }: PropPlayerHeaderProps) {
  const matchup = `${player.teamAbbr} ${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`;
  return (
    <header {...flashKey(standOutTargets.hero)} className="flex items-start gap-3">
      <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-12 shrink-0" />
      <div className="min-w-0">
        <h2 className="text-title font-semibold break-words text-fg">{player.name}</h2>
        <p className="text-label text-fg-muted">
          {player.position} · {matchup}
          {tip ? ` · ${tip}` : ""}
          {player.out ? " · Out" : ""}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 empty:hidden">
          {player.impactNote ? (
            <span {...flashKey(standOutTargets.teammate)} className="rounded-full bg-tint px-2.5 py-1 text-label text-fg">
              {player.impactNote}
            </span>
          ) : null}
          {player.oppRank ? (
            <span className="rounded-full bg-good/15 px-2.5 py-1 text-label text-good-pale">
              vs {player.opponentAbbr} #{player.oppRank.rank} {player.oppRank.label}
            </span>
          ) : null}
          {research ? <TonightChips research={research} /> : null}
        </div>
      </div>
    </header>
  );
}
