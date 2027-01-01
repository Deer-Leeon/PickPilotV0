"use client";

import type { SlateHit } from "@/lib/search/slateSearch";
import { SearchHit } from "./SearchHit";
import type { PlayersSearch } from "./usePlayersSearch";

export interface HitListProps {
  listId: string;
  search: PlayersSearch;
  active: number;
  setActive: (index: number) => void;
  /** The arrow keys reached the active result, so its hint is open. */
  hint: boolean;
  dropHint: () => void;
  onPick: (hit: SlateHit) => void;
  /** Draws each line with its prices. */
  odds?: boolean;
  /** The open player. */
  selectedId?: string | null;
}

/** Headed groups of results. The arrow keys walk them as one list. */
export function SearchHitList({ sections, label, listId, search, active, setActive, hint, dropHint, onPick, odds, selectedId }: HitListProps & { sections: readonly { heading: string; hits: readonly SlateHit[] }[]; label: string }) {
  const starts = sections.map((_, index) => sections.slice(0, index).reduce((sum, section) => sum + section.hits.length, 0));
  return (
    <ul id={listId} role="listbox" aria-label={label} className="flex flex-col gap-2">
      {sections.map((section, at) => (
        <li key={section.heading} role="presentation">
          <p id={`${listId}-h${at}`} className="px-2 pb-1 text-caption font-semibold text-fg-subtle">
            {section.heading}
          </p>
          <ul role="group" aria-labelledby={`${listId}-h${at}`} className="flex flex-col gap-0.5">
            {section.hits.map((hit, local) => {
              const index = starts[at]! + local;
              return (
                <SearchHit
                  key={hit.key}
                  hit={hit}
                  id={`${listId}-${index}`}
                  active={index === active}
                  held={hint && index === active}
                  onRelease={dropHint}
                  href={search.hrefFor(hit)}
                  onPick={() => onPick(hit)}
                  odds={odds}
                  current={Boolean(selectedId) && hit.kind === "player" && hit.id === selectedId && hit.tonight}
                  onHover={() => {
                    setActive(index);
                    search.warm(hit);
                  }}
                />
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}
