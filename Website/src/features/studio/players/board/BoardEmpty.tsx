"use client";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { noMatchHint, SearchSuggestions } from "../search/SearchNotes";
import type { BoardModel } from "./useBoard";

/** What the board says when no row is left. */
export function BoardEmpty({ board: { results, search, reset } }: { board: BoardModel }) {
  const elsewhere = (results?.strip.length ?? 0) > 0;
  const suggestions = results?.suggestions ?? [];
  const waiting = results && !elsewhere && search.league === "loading";
  return (
    <EmptyState
      className="mx-3 mt-2 rounded-xl bg-card"
      title={waiting ? "Searching other nights…" : elsewhere ? "No matches on this night" : results ? "No matching players or games" : "No players listed"}
      description={waiting ? undefined : elsewhere ? "Pick one of the matches above." : results ? noMatchHint(suggestions, results.chips.length > 0) : "Choose other games or stats."}
      action={
        <div className="flex flex-col items-center gap-3">
          {suggestions.length > 0 ? <SearchSuggestions names={suggestions} onPick={search.setQuery} /> : null}
          <Button onClick={reset} className="max-sm:h-11">
            Reset filters
          </Button>
        </div>
      }
    />
  );
}
