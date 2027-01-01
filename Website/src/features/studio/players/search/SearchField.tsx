"use client";

import { SearchIcon } from "@/components/shell/icons";
import { SEARCH_INPUT_PROPS } from "@/components/ui/searchInput";
import { cn } from "@/lib/cn";
import type { SearchKeys } from "./useSearchKeys";

/** The field that finds any player or game. */
export function SearchField({
  keys,
  placeholder = "Search players or games",
  fill = "bg-inset",
  className,
}: {
  keys: SearchKeys;
  placeholder?: string;
  fill?: string;
  className?: string;
}) {
  const { query, field, listId, setQuery, setFocused } = keys;
  return (
    <div className={cn("relative", className)}>
      <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-fg-subtle" />
      <input
        {...SEARCH_INPUT_PROPS}
        ref={field}
        data-column-search=""
        role="combobox"
        aria-label="Search players and games"
        aria-expanded={keys.expanded}
        aria-controls={keys.expanded ? listId : undefined}
        aria-activedescendant={keys.activeId}
        aria-autocomplete="list"
        aria-keyshortcuts={keys.shortcuts ? "/ Control+K Meta+K" : undefined}
        placeholder={placeholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={keys.onKeyDown}
        className={cn("h-9 w-full appearance-none rounded-lg pr-9 pl-8 text-body text-fg outline-none placeholder:text-fg-subtle focus-visible:ring-2 focus-visible:ring-accent max-sm:h-11 max-sm:pr-11 max-sm:text-name [&::-webkit-search-cancel-button]:hidden", fill)}
      />
      {query ? (
        <button
          type="button"
          aria-label="Clear search"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setQuery("");
            field.current?.focus();
          }}
          className="absolute inset-y-0 right-0 flex w-9 items-center justify-center rounded-lg text-name text-fg-muted transition-colors hover:text-fg active:bg-raised max-sm:w-11 max-sm:rounded-none"
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : !keys.shortcuts || keys.focused ? null : (
        <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded bg-tint px-1.5 font-sans text-caption text-fg-subtle max-sm:hidden">
          /
        </kbd>
      )}
    </div>
  );
}
