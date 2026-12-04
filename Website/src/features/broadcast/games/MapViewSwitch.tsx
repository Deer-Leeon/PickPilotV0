"use client";

import { cn } from "@/lib/cn";
import type { BroadcastView } from "../broadcastParams";

const VIEWS: readonly { id: BroadcastView; label: string }[] = [
  { id: "board", label: "Board" },
  { id: "map", label: "Map" },
];

/** Board | Map. Map fills the page; Board is the slate. */
export function MapViewSwitch({ view, onView, className }: { view: BroadcastView; onView: (view: BroadcastView) => void; className?: string }) {
  return (
    <div role="group" aria-label="View" className={cn("flex gap-1", className)}>
      {VIEWS.map((entry) => (
        <button
          key={entry.id}
          type="button"
          aria-pressed={view === entry.id}
          onClick={() => onView(entry.id)}
          className={cn(
            "rounded-full px-3 py-1 text-label whitespace-nowrap transition-colors",
            view === entry.id ? "bg-accent-soft text-accent-fg" : "bg-raised text-fg-soft hover:bg-active hover:text-fg",
          )}
        >
          {entry.label}
        </button>
      ))}
    </div>
  );
}
