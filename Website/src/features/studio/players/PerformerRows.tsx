"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { rateToneClass } from "@/components/research/rateTone";
import { rowLineLabel } from "@/lib/research/propWording";
import { PerformerLink } from "./PerformerLink";

/** The same row the featured list and every list under it share. */
export function PerformerRows({
  rows,
  onOpen,
  hrefFor,
  onWarm,
}: {
  rows: readonly BoardRow[];
  onOpen: (id: string) => void;
  hrefFor: (id: string) => string;
  onWarm?: (id: string) => void;
}) {
  return (
    <ul className="flex flex-col px-2">
      {rows.map((row) => {
        const detail = playedLine(row);
        const club = [row.position, row.teamAbbr].filter((part) => part.length > 0).join(" · ");
        return (
          <li key={row.id}>
            <PerformerLink
              row={row}
              href={hrefFor(row.id)}
              onOpen={onOpen}
              onWarm={onWarm}
              className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-2 hover:bg-raised active:bg-raised"
            >
              <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-10!" />
              <span className="min-w-0 flex-1">
                <span className="block text-label font-semibold text-balance text-fg">{row.name}</span>
                {club ? <span className="block text-caption text-fg-muted">{club}</span> : null}
                {detail ? <span className="block text-caption tabular-nums text-fg-muted">{detail}</span> : null}
              </span>
              {row.rate !== null ? (
                <span className="shrink-0 text-right">
                  <span className="block text-caption text-fg-subtle">L10</span>
                  <span className={cn("block text-body font-semibold tabular-nums", rateToneClass(row.rate))}>{formatPercent(row.rate)}</span>
                </span>
              ) : null}
            </PerformerLink>
          </li>
        );
      })}
    </ul>
  );
}

/** The posted line and how many of the last 10 cleared it. A missing sample stays off the row. */
function playedLine(row: BoardRow): string | null {
  const line = rowLineLabel(row);
  const sample = row.hits !== null && row.total !== null ? `${row.hits} of ${row.total}` : null;
  if (line && sample) return `${line} · ${sample}`;
  return line ?? sample;
}
