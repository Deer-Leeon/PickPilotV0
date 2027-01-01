import type { ReactNode } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { InjuryMark } from "@/components/research/InjuryMark";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { cn } from "@/lib/cn";
import { formatAverage } from "@/lib/format";
import type { TeammateAbsence } from "@/lib/research/standOuts/signals";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

interface PropPlayerHeaderProps {
  player: BroadcastPropPlayer;
  tip: string | null;
  /** Studio's headline face. The default is the app's text face. */
  display?: boolean;
  /** One reading per teammate who is out tonight. Empty when nobody qualifies. */
  absences?: readonly TeammateAbsence[];
  /** A control beside the name, such as Change player while the roster column is hidden. */
  action?: ReactNode;
  /** The player's game, on the same row as his name. */
  game?: ReactNode;
  /** Leave the matchup and tip off the line under the name, when the page names the game itself. */
  hideMatchup?: boolean;
}

/** Who is on the chart: his full name, injury mark, team, matchup, tip time, and the games without a teammate who is out. */
export function PropPlayerHeader({ player, tip, display = false, absences = [], action, game, hideMatchup = false }: PropPlayerHeaderProps) {
  const matchup = `${player.teamAbbr} ${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`;
  return (
    <header {...flashKey(standOutTargets.hero)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-center gap-4">
          <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-12 shrink-0" />
          <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h2 className={cn("min-w-0", display ? "font-display text-title font-bold tracking-tight break-words text-fg" : "text-title font-semibold break-words text-fg")}>{player.name}</h2>
            {action}
          </div>
          <p className={cn("text-label text-fg-muted", player.injury && "max-sm:py-3")}>
            {player.position}
            {player.injury ? (
              <>
                {player.position ? " · " : ""}
                <InjuryMark mark={player.injury} written />
              </>
            ) : null}
            {hideMatchup ? "" : ` · ${matchup}`}
            {!hideMatchup && tip ? ` · ${tip}` : ""}
          </p>
          {absences.length > 0 ? (
            <div className="mt-1 space-y-0.5">
              {absences.map((line) => (
                <p key={line.id} className="text-body break-words text-fg-muted">
                  Without <span className="text-fg">{line.name}</span>
                  <span className="text-fg-subtle"> · </span>
                  <span className="tabular-nums text-fg">{line.games}</span> games
                  <span className="text-fg-subtle"> · </span>
                  <span className={cn("tabular-nums", line.tone === "good" && "text-good-fg", line.tone === "bad" && "text-bad-fg", line.tone === null && "text-fg")}>
                    {formatAverage(line.without)}
                  </span>{" "}
                  {line.noun}
                  <span className="text-fg-subtle"> · </span>
                  from <span className="tabular-nums text-fg">{formatAverage(line.together)}</span>
                </p>
              ))}
            </div>
          ) : null}
          </div>
        </div>
        {game ? <div className="max-sm:flex max-sm:w-full max-sm:justify-center">{game}</div> : null}
      </div>
    </header>
  );
}
