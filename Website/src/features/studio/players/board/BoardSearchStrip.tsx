"use client";

import { SearchHit } from "../search/SearchHit";
import type { BoardSearchKeys } from "./BoardSearch";
import type { BoardModel } from "./useBoard";

/** Matching games on this night, and players and games on other nights. */
export function BoardSearchStrip({ board: { search, results }, keys }: { board: BoardModel; keys: BoardSearchKeys }) {
  if (!results || results.strip.length === 0) return null;
  return (
    <ul role="group" aria-label="Games and other nights" data-board-strip="" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-2 px-3 pb-2">
      {results.strip.map((hit, index) => (
        <SearchHit
          key={hit.key}
          strip
          hit={hit}
          id={`${keys.listId}-${index}`}
          active={index === keys.active}
          held={keys.hint && index === keys.active}
          onRelease={keys.dropHint}
          href={search.hrefFor(hit)}
          onPick={() => keys.pickHit(hit)}
          onHover={() => {
            keys.setActive(index);
            search.warm(hit);
          }}
        />
      ))}
    </ul>
  );
}
