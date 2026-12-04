"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { SlipLegCard } from "./SlipLegCard";
import { useSlip } from "./useSlip";

/**
 * The saved picks, or the empty state.
 * `bookTile` names each pick's book with its tile; a shell without the league's books leaves it off.
 */
export function SlipBody({ bookTile = false }: { bookTile?: boolean }) {
  const { legs, remove, clear } = useSlip();

  if (legs.length === 0) {
    return (
      <EmptyState
        className="flex-1"
        title="Your research slip"
        description="Select any odd to start researching. Picks you add are saved on this device."
      />
    );
  }
  return (
    <>
      <ul className="flex-1 space-y-3 overflow-y-auto p-4">
        {legs.map((leg) => (
          <SlipLegCard key={leg.id} leg={leg} onRemove={remove} bookTile={bookTile} />
        ))}
      </ul>
      <div className="flex shrink-0 items-center justify-between px-4 py-3 text-[11px] text-fg-subtle">
        <span>For research only. No bets are placed.</span>
        <button type="button" onClick={clear} className="font-medium text-fg-muted transition hover:text-fg">
          Clear all
        </button>
      </div>
    </>
  );
}

