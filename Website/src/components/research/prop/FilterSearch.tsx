"use client";

import { useState } from "react";
import { blurOnEnter, SEARCH_INPUT_PROPS } from "@/components/ui/searchInput";

const EXAMPLES = ["away vs top 10 defense", "bad transition d at home", "30+ min no blowouts"];

/** What the search understood, in words ready to draw. */
export interface SearchOffer {
  /** "Away", "DefRtg #1–#10". Empty when nothing can be applied. */
  parts: readonly string[];
  /** Games that match once it is applied, across the chosen seasons. */
  games: number;
  /** "Away replaces Home", a season he did not play, a filter with no data. */
  notes: readonly string[];
  unknown: readonly string[];
}

/** The filter search. Typing only offers; Enter or a tap on the row applies every filter it understood. */
export function FilterSearch({ query, offer, onQuery, onApply }: { query: string; offer: SearchOffer; onQuery: (query: string) => void; onApply: () => void }) {
  const [used, setUsed] = useState(false);
  const ready = offer.parts.length > 0;
  const typing = query.trim().length > 0;
  return (
    <div className="flex flex-col gap-2">
      <input
        {...SEARCH_INPUT_PROPS}
        value={query}
        onFocus={() => setUsed(true)}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing && ready) onApply();
          blurOnEnter(event);
        }}
        aria-label="Search filters"
        placeholder="Search filters"
        className="w-full rounded-md bg-control px-2.5 py-1.5 text-name text-fg placeholder:text-fg-muted max-sm:h-11"
      />
      {used && !typing ? (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Example searches">
          <span className="text-caption text-fg-muted">Try</span>
          {EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => onQuery(example)} className="rounded-md bg-control px-2 py-1 text-caption text-fg-soft hover:bg-control-hover active:bg-control-hover max-sm:h-11">
              {example}
            </button>
          ))}
        </div>
      ) : null}
      {typing && ready ? (
        <button type="button" data-apply-search="" onClick={onApply} className="flex w-full flex-col gap-0.5 rounded-md bg-selected px-2.5 py-2 text-left text-selected-fg max-sm:min-h-11">
          <span className="text-name font-semibold">{offer.parts.length > 1 ? "Apply all" : "Apply"}</span>
          <span className="text-caption">{offer.parts.join(" + ")}</span>
          <span className="text-caption tabular-nums">{offer.games === 0 ? "No matching games" : offer.games === 1 ? "1 matching game" : `${offer.games} matching games`}</span>
        </button>
      ) : null}
      {typing ? (
        <div aria-live="polite" className="flex flex-col gap-1 text-caption text-fg-muted empty:hidden">
          {offer.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
          {offer.unknown.length > 0 ? <p data-search-unknown="">Not understood: {offer.unknown.join(", ")}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
