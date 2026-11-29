"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { BroadcastPropPlayer } from "./broadcastProps";

/** One player in the shared roster, with the Over check and an optional compare button. */
export function PropRosterRow({
  league,
  player,
  selected,
  compared,
  onSelect,
  onCompare,
}: {
  league: string;
  player: BroadcastPropPlayer;
  selected: boolean;
  compared: boolean;
  onSelect: (id: string) => void;
  onCompare?: (id: string) => void;
}) {
  const { legs, toggle } = useSlip();
  const prop = player.prop;
  const over = prop ? legs.some((leg) => leg.id === `prop:${player.id}:${prop.stat}:over:${prop.line}`) : false;
  const saveOver = () => {
    if (!prop || prop.overPrice === 0) return;
    toggle(propLeg({
      league,
      playerId: player.id,
      playerName: player.name,
      stat: prop.stat,
      line: prop.line,
      side: "over",
      price: prop.overPrice,
      book: prop.overBook,
      matchup: `${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`,
      hits: player.hits?.hits,
      sample: player.hits?.total,
    }));
  };
  return (
    <li className={cn("flex items-center gap-1 rounded-lg pr-1", selected ? "border border-amber-400/80 bg-amber-500/10" : "border border-transparent")}>
      {prop ? (
        <button
          type="button"
          aria-pressed={over}
          aria-label={over ? `Remove ${player.name} over` : `Save ${player.name} over`}
          disabled={prop.overPrice === 0}
          onClick={(event) => {
            event.stopPropagation();
            saveOver();
          }}
          className={cn(
            "grid size-[22px] shrink-0 place-items-center rounded font-mono text-[11px]",
            over ? "border border-amber-400/60 bg-amber-500/15 text-amber-300" : "border border-white/10 text-zinc-400 hover:text-white",
          )}
        >
          {over ? "✓" : "+"}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => onSelect(player.id)}
        aria-pressed={selected}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1.5 text-left transition hover:bg-white/5"
      >
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-8" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-white">
            {player.name} <span className="font-normal text-warm-muted">{player.position}</span>
          </span>
          {prop ? (
            <span className="block truncate font-mono text-[10px] text-warm-muted">
              O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
              {prop.overPrice !== 0 ? ` · ${formatOdds(prop.overPrice)}` : ""}
              {player.hits ? ` · ${player.hits.hits}/${player.hits.total}` : ""}
            </span>
          ) : null}
        </span>
        {prop ? <GradeBadge grade={prop.grade} /> : null}
      </button>
      {onCompare ? (
        <button
          type="button"
          aria-pressed={compared}
          aria-label={compared ? `Clear ${player.name} from comparison` : `Compare ${player.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onCompare(player.id);
          }}
          className={cn(
            "shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px]",
            compared ? "bg-emerald-400/20 text-emerald-300" : "text-warm-muted hover:text-warm",
          )}
        >
          {compared ? "B" : "VS"}
        </button>
      ) : null}
    </li>
  );
}
