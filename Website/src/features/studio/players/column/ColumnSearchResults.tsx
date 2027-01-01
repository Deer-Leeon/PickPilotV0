"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { ShowMoreButton } from "@/components/ui/ShowMoreButton";
import { SearchChips } from "../search/SearchChips";
import { SearchHitList, type HitListProps } from "../search/SearchHitList";
import { DroppedWords, noMatchHint, OtherNightsFailed, SearchSuggestions } from "../search/SearchNotes";
import type { ColumnSearch } from "../search/useColumnSearch";

/** What the typed query found, in place of the list of games. */
export function ColumnSearchResults({ onQuery, ...list }: Omit<HitListProps, "search"> & { search: ColumnSearch; onQuery: (query: string) => void }) {
  const { search } = list;
  const results = search.results;
  if (!results) return null;
  const { chips, sections, dropped, suggestions } = results;
  const count = sections.reduce((sum, section) => sum + section.hits.length, 0);
  return (
    <div data-column-results="">
      <p role="status" className="sr-only">
        {count === 0 ? "No results" : `${count} ${count === 1 ? "result" : "results"}`}
      </p>
      <SearchChips chips={chips} onRemove={onQuery} />
      <DroppedWords words={dropped} className="px-2 pb-2" />
      {count > 0 ? (
        <>
          <SearchHitList {...list} sections={sections} label="Search results" />
          {search.more > 0 ? (
            <div className="px-2 pt-2">
              <ShowMoreButton open={false} folded={search.more} controls={list.listId} onToggle={search.showMore} className="min-h-9 w-full rounded-lg bg-tint hover:bg-raised active:bg-raised max-sm:min-h-11" />
            </div>
          ) : null}
        </>
      ) : search.league === "loading" ? (
        <p className="px-2 py-6 text-center text-body text-fg-muted">Searching other nights…</p>
      ) : (
        <EmptyState
          className="px-2! py-6!"
          title="No matching players or games"
          description={noMatchHint(suggestions, chips.length > 0)}
          action={
            suggestions.length > 0 ? (
              <SearchSuggestions names={suggestions} onPick={onQuery} />
            ) : undefined
          }
        />
      )}
      {search.league === "failed" ? <OtherNightsFailed className="px-2 pt-3" /> : null}
    </div>
  );
}
