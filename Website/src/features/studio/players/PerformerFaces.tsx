"use client";

import { playerHeadshotUrl } from "@/components/media/imageUrls";
import { useImageStatus } from "@/components/media/useImageStatus";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { PerformerLink } from "./PerformerLink";

/** Second, then the best in the middle, then third. One or two stay in rank order. */
function podium(rows: readonly BoardRow[]): { row: BoardRow; lead: boolean }[] {
  const [first, second, third] = rows;
  if (!first) return [];
  if (!second) return [{ row: first, lead: true }];
  if (!third) return [{ row: first, lead: true }, { row: second, lead: false }];
  return [
    { row: second, lead: false },
    { row: first, lead: true },
    { row: third, lead: false },
  ];
}

/** The featured names as cutouts. With three, the best stands in the middle, larger, and in front so the shoulders overlap. */
export function PerformerFaces({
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
  const seats = podium(rows);
  const crowd = seats.length === 3;
  return (
    <ul className="isolate flex items-end justify-center px-1 pt-4 pb-1">
      {seats.map(({ row, lead }) => (
        <li
          key={row.id}
          className={cn(
            "relative min-w-0",
            seats.length === 1 && "w-56",
            seats.length === 2 && (lead ? "z-10 -mr-7 w-[58%]" : "w-[50%]"),
            crowd && (lead ? "z-10 -mx-[9%] w-[48%]" : "w-[34%]"),
          )}
        >
          <PerformerLink row={row} href={hrefFor(row.id)} onOpen={onOpen} onWarm={onWarm} className="flex min-h-11 w-full items-end justify-center">
            <Face row={row} lead={lead} />
          </PerformerLink>
        </li>
      ))}
    </ul>
  );
}

function Face({ row, lead }: { row: BoardRow; lead: boolean }) {
  const src = playerHeadshotUrl(row.headshotKey, "stage");
  const { ref, failed, onError } = useImageStatus(src);
  const shown = src !== null && !failed;
  return (
    <span className={cn("flex w-full justify-center", shown ? "items-end" : "h-24 items-center")}>
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote headshots from a host we do not control or optimise
        <img
          ref={ref}
          src={src}
          alt=""
          draggable={false}
          onError={onError}
          className={cn("h-auto max-w-none", lead ? "w-[128%]" : "w-[122%]")}
        />
      ) : (
        <span aria-hidden="true" className="font-mono text-caption font-semibold text-fg-muted">
          {initials(row.name)}
        </span>
      )}
    </span>
  );
}
