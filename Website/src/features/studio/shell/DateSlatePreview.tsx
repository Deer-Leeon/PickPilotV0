"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { ShellGame } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { LogoDisc } from "./DateTeamFilter";

/** The night under the pointer: each game on one line, beside the date menu. */
export function DateSlatePreview({ label, games, onLeave }: { label: string; games: readonly ShellGame[]; onLeave: () => void }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const update = () => setMoreBelow(list.scrollTop + list.clientHeight < list.scrollHeight - 1);
    update();
    list.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [label, games.length]);
  return (
    <div
      role="region"
      data-slate-preview=""
      className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-lg bg-raised shadow-xl"
      aria-label={`${label} games`}
      onPointerLeave={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Element && next.closest("[data-night]")) return;
        onLeave();
      }}
    >
      <p className="shrink-0 px-3 pt-2.5 pb-1 text-label font-semibold text-fg">{label}</p>
      <ul ref={listRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-1.5 pb-2">
        {games.map((game) => (
          <li key={game.id} className="flex items-center gap-2 px-1.5 py-1.5">
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <LogoDisc team={game.away.team} className="size-7" />
              <span className="text-body font-semibold text-fg">{game.away.team.abbr}</span>
              <span className="text-caption text-fg-muted">@</span>
              <LogoDisc team={game.home.team} className="size-7" />
              <span className="text-body font-semibold text-fg">{game.home.team.abbr}</span>
            </span>
            <span className="shrink-0 text-caption text-fg-muted tabular-nums">{formatTipTime(game.startsAt)}</span>
          </li>
        ))}
      </ul>
      {moreBelow ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-raised to-transparent" /> : null}
    </div>
  );
}
