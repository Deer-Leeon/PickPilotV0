"use client";

import type { BookId } from "@/data/types";
import { cn } from "@/lib/cn";
import { useSportsbook } from "./sportsbooks";

/**
 * The sportsbook a price comes from: its code on the book's brand colour.
 * A book the data does not describe keeps a neutral tile rather than a guessed colour.
 */
export function BookBadge({ book, className }: { book: BookId; className?: string }) {
  const known = useSportsbook(book);
  return (
    <span
      title={known?.name ?? book}
      style={known ? { background: known.color, color: known.onColor } : undefined}
      className={cn(
        // One width for every code, so prices line up down a column.
        "inline-flex h-5 w-8 shrink-0 items-center justify-center rounded text-caption leading-none font-bold tracking-tight",
        !known && "bg-tint text-fg-muted",
        className,
      )}
    >
      <span aria-hidden="true">{book}</span>
      <span className="sr-only">{known?.name ?? book}</span>
    </span>
  );
}
