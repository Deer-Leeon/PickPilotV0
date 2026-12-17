"use client";

import type { CSSProperties } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
/** One player in the shared roster, with the Over check. */
export function PropRosterRow({
  league,
  player,
  side,
  selected,
  brief = false,
  onSelect,
  href,
  style,
}: {
  league: string;
  player: BroadcastPropPlayer;
  side: "away" | "home";
  selected: boolean;
  /** Name, line and grade only. The price and the record stay on the chart. */
  brief?: boolean;
  onSelect: (id: string) => void;
  href: string;
  style?: CSSProperties;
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
    <li className={cn("roster-row rounded-lg", selected && "bg-accent-soft")} data-side={side} data-stat={player.prop?.stat ?? ""} style={style}>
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
        <a
          href={href}
          onClick={(event) => openPlayerClick(event, () => onSelect(player.id))}
          aria-current={selected ? "true" : undefined}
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
          {prop?.grade ? <GradeBadge grade={prop.grade} /> : null}
        </a>
      </div>
    </li>
  );
}
