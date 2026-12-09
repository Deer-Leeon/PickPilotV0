"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { cn } from "@/lib/cn";
import { GradeBadge } from "@/components/ui/Badge";
import { SheetPicker } from "@/components/ui/SheetPicker";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { PropRosterBody, type PropRosterBodyProps } from "./PropRosterBody";

interface PropRosterProps extends Omit<PropRosterBodyProps, "listClassName"> {
  /** The player in front, named on the phone's picker row. */
  current: BroadcastPropPlayer | null;
}

/**
 * The game's players and their featured props: a narrow column beside the
 * chart from a medium page. Below it, one row names the player in front and
 * opens the roster as a sheet, so the chart is not pushed down by the list.
 */
export function PropRoster({ current, onSelect, onCompare, brief, touch, ...body }: PropRosterProps) {
  const prop = current?.prop ?? null;
  // The sheet rises from the bottom only on a phone; the side sheet from 640px keeps the column's sizes.
  const phone = !useMediaQuery(MEDIA.sm);
  return (
    <>
      <aside className={cn("hidden shrink-0 flex-col bg-card @3xl:flex", brief ? "@3xl:w-72" : "@3xl:w-64")}>
        <PropRosterBody {...body} brief={brief} onSelect={onSelect} onCompare={onCompare} listClassName="min-h-0 flex-1 overflow-y-auto" />
      </aside>
      <SheetPicker
        className="mx-3 mt-3 rounded-xl bg-card px-3 py-2.5 @3xl:hidden"
        title="Players"
        size="tall"
        actionLabel={current ? "Change player" : "Choose a player"}
        disabled={!body.game}
        summary={
          current ? (
            <>
              <PlayerAvatar name={current.name} headshotKey={current.headshotKey} className="size-9" />
              <div className="min-w-0 flex-1">
                <p className="text-body font-semibold break-words text-fg">{current.name}</p>
                <p className="flex items-center gap-1.5 text-label text-fg-muted">
                  <span>
                    {current.teamAbbr} · {current.position}
                    {prop ? ` · O ${prop.line} ${STAT_FAMILIES[prop.stat].shortLabel}` : ""}
                  </span>
                  {prop ? <GradeBadge grade={prop.grade} /> : null}
                </p>
              </div>
            </>
          ) : (
            <p className="min-w-0 flex-1 text-body text-fg-muted">No player chosen</p>
          )
        }
      >
        {(close) => (
          <PropRosterBody
            {...body}
            brief={brief}
            touch={touch && phone}
            onSelect={(id) => {
              close();
              onSelect(id);
            }}
            onCompare={
              onCompare
                ? (id) => {
                    close();
                    onCompare(id);
                  }
                : undefined
            }
          />
        )}
      </SheetPicker>
    </>
  );
}
