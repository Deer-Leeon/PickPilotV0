import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

interface PropPlayerHeaderProps {
  player: BroadcastPropPlayer;
  tip: string | null;
  /** Studio's headline face. The default is the app's text face. */
  display?: boolean;
}

/** Who is on the chart: his full name, team, matchup, and tip time. */
export function PropPlayerHeader({ player, tip, display = false }: PropPlayerHeaderProps) {
  const matchup = `${player.teamAbbr} ${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`;
  return (
    <header {...flashKey(standOutTargets.hero)} className="flex items-start gap-4">
      <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-12 shrink-0" />
      <div className="min-w-0">
        <h2 className={display ? "font-display text-title font-bold tracking-tight break-words text-fg" : "text-title font-semibold break-words text-fg"}>{player.name}</h2>
        <p className="text-label text-fg-muted">
          {player.position} · {matchup}
          {tip ? ` · ${tip}` : ""}
          {player.out ? " · Out" : ""}
        </p>
      </div>
    </header>
  );
}
