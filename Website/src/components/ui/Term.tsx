"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AnchoredPopover } from "./AnchoredPopover";
import { touchClass, usePhoneLook } from "./phoneLook";
import { useHintPopover } from "./useHintPopover";

interface TermProps {
  /** What the visitor sees, e.g. "USG%". Defaults to `term`. */
  children?: ReactNode;
  /** The word being defined, shown in bold in the popover. */
  term: string;
  definition: string;
  /** Punctuation right after the term. A line may break before anything that follows a button, so this is kept on the term's line. */
  after?: string;
  className?: string;
}

/**
 * An abbreviation or label with its plain-English meaning one tap away.
 * Dotted underline; the definition opens on tap, click, Enter, or mouse hover,
 * and Escape closes it. Do not place it inside another button or link.
 */
export function Term({ children, term, definition, after, className }: TermProps) {
  const { trigger, bubble } = useHintPopover();
  // The 44px tap area reaches past the word, so whatever sits next to a Term must leave it room.
  const touch = touchClass(usePhoneLook(), "max-sm:tap-target");

  const button = (
    <button
      {...trigger}
      className={cn(
        "cursor-help rounded-sm underline decoration-fg-faint decoration-dotted underline-offset-2 hover:decoration-fg-muted",
        touch,
        className,
      )}
    >
      {children ?? term}
    </button>
  );

  return (
    <>
      {after ? (
        <span className="whitespace-nowrap">
          {button}
          {after}
        </span>
      ) : (
        button
      )}
      <AnchoredPopover
        {...bubble}
        className="max-w-64 px-3 py-2 text-label text-fg-soft"
      >
        <span className="block font-semibold text-fg">{term}</span>
        <span className="mt-0.5 block">{definition}</span>
      </AnchoredPopover>
    </>
  );
}
