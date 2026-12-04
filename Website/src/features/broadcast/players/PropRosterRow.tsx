"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";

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
    <li className={cn("flex items-center gap-1 rounded-lg pr-1", selected && "bg-accent-soft")}>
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
            "grid size-[22px] shrink-0 place-items-center rounded text-label",
            over ? "bg-accent-soft text-accent-fg" : "bg-tint text-fg-muted hover:text-fg",
          )}
        >
          {over ? "✓" : "+"}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => onSelect(player.id)}
        aria-pressed={selected}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1.5 text-left transition hover:bg-tint"
      >
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-8" />
        <span className="min-w-0 flex-1">
          <span className="block text-body font-medium break-words text-fg">
            {player.name} <span className="font-normal text-fg-muted">{player.position}</span>
          </span>
          {prop ? (
            <span className="block font-mono text-caption text-fg-muted">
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
            "min-h-8 shrink-0 rounded-full px-2 py-1.5 text-caption sm:min-h-0 sm:px-1.5 sm:py-0.5",
            compared ? "bg-good/20 text-good-fg" : "text-fg-muted hover:text-fg",
          )}
        >
          {compared ? "B" : "vs"}
        </button>
      ) : null}
    </li>
  );
}
