"use client";

import { SearchIcon } from "@/components/shell/icons";
import { blurOnEnter, SEARCH_INPUT_PROPS } from "@/components/ui/searchInput";
import { cn } from "@/lib/cn";

/** A name search on an inset well. */
export function StudioSearchField({ value, onChange, label, className }: { value: string; onChange: (value: string) => void; label: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-fg-subtle" />
      <input
        {...SEARCH_INPUT_PROPS}
        onKeyDown={blurOnEnter}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        aria-label={label}
        className="w-full rounded-lg bg-inset py-2 pr-2 pl-8 text-body text-fg outline-none placeholder:text-fg-subtle focus-visible:ring-2 focus-visible:ring-accent max-sm:h-11 max-sm:text-name"
      />
    </div>
  );
}
