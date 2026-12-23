"use client";

import type { ReactNode } from "react";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

/** One performer, as an address. A plain click opens him here; a modified click follows the address. */
export function PerformerLink({
  row,
  href,
  onOpen,
  onWarm,
  className,
  children,
}: {
  row: BoardRow;
  href: string;
  onOpen: (id: string) => void;
  onWarm?: (id: string) => void;
  className?: string;
  children: ReactNode;
}) {
  const warm = () => onWarm?.(row.id);
  return (
    <a
      href={href}
      {...flashKey(standOutTargets.player(row.id))}
      onClick={(event) => openPlayerClick(event, () => onOpen(row.id))}
      onPointerEnter={warm}
      onFocus={warm}
      aria-label={`Research ${row.name}`}
      className={className}
    >
      {children}
    </a>
  );
}
