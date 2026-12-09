"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { lastName } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";

/** One player in the shared roster, with the Over check and an optional compare button. */
export function PropRosterRow({
  league,
  player,
  selected,
  compared,
  brief = false,
  touch = false,
  onSelect,
  onCompare,
}: {
  league: string;
  player: BroadcastPropPlayer;
  selected: boolean;
  compared: boolean;
  /** Name, line and grade only. The price and the record stay on the chart. */
  brief?: boolean;
  /** A 44px compare button, for a phone sheet. */
  touch?: boolean;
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
  const across = player.opponentName;
  return (
    <li className={cn("rounded-lg", selected && "bg-accent-soft")}>
      <div className={cn("flex items-center gap-2", brief ? "px-1" : "pr-1")}>
        {prop && !brief ? (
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
          aria-label={`Show ${player.name}`}
          className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left transition hover:bg-raised/70 active:bg-raised/70", brief ? "px-2 py-2" : "py-1.5")}
        >
          <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-8" />
          <span className="min-w-0 flex-1">
            <span className="block text-body font-medium break-words text-fg">
              {player.name} <span className="font-normal text-fg-muted">{player.position}</span>
            </span>
            {prop ? (
              <span className="mt-0.5 block text-label text-fg-muted tabular-nums">
                Over {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
                {brief ? null : (
                  <>
                    {prop.overPrice !== 0 ? ` · ${formatOdds(prop.overPrice)}` : ""}
                    {player.hits ? ` · ${player.hits.hits}/${player.hits.total}` : ""}
                  </>
                )}
              </span>
            ) : null}
          </span>
          {prop ? <GradeBadge grade={prop.grade} /> : null}
        </button>
      </div>
      {onCompare && across ? (
        <div className={cn("pb-1.5", brief ? "px-2" : "pr-1 pl-1")}>
          <button
            type="button"
            aria-pressed={compared}
            aria-label={
              compared ? `Stop comparing ${player.name} with ${across}` : `Compare ${player.name} with ${across}, the player across from him`
            }
            onClick={() => onCompare(player.id)}
            className={cn(
              "w-full rounded-md px-2 text-left text-caption font-medium",
              touch ? "h-11" : "py-1",
              compared ? "bg-selected text-selected-fg" : "bg-inset text-fg-soft hover:bg-raised hover:text-fg active:bg-raised",
            )}
          >
            vs {lastName(across)}
          </button>
        </div>
      ) : null}
    </li>
  );
}
