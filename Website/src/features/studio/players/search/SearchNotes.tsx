"use client";

import { CONTROL_FILL } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/** Queries to try with one press: the closest names, or examples. */
export function SearchSuggestions({ names, onPick, className = "justify-center" }: { names: readonly string[]; onPick: (query: string) => void; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {names.map((name) => (
        <button key={name} type="button" onClick={() => onPick(name)} className={cn("min-h-8 rounded-lg px-3 py-1 text-label font-medium transition-colors max-sm:min-h-11", CONTROL_FILL)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** The words the search left out. */
export function DroppedWords({ words, className }: { words: readonly string[]; className?: string }) {
  if (words.length === 0) return null;
  return <p className={cn("text-caption text-fg-muted", className)}>Nothing matched “{words.join(" ")}”, so it was left out.</p>;
}

export function OtherNightsFailed({ className }: { className?: string }) {
  return <p className={cn("text-caption text-fg-muted", className)}>Other nights did not load. These results are from this night only.</p>;
}

/** What to try when nothing matched. */
export function noMatchHint(suggestions: readonly string[], filtered: boolean): string {
  return suggestions.length > 0 ? "Did you mean one of these?" : filtered ? "Try removing a filter." : "Try a name, a team or a matchup.";
}
