"use client";

import { cn } from "@/lib/cn";
import { PROP_CATEGORIES, type PropCategory } from "@/lib/research/broadcast/propQueue";

/** Edge Radar's stat and top-grade filters. */
export function EdgeRadarFilters({
  category,
  gradeTopOnly,
  onCategory,
  onGradeTopOnly,
}: {
  category: PropCategory;
  gradeTopOnly: boolean;
  onCategory: (category: PropCategory) => void;
  onGradeTopOnly: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-lg bg-card px-3 py-1.5">
      {PROP_CATEGORIES.map((stat) => (
        <FilterPill key={stat} pressed={category === stat} onClick={() => onCategory(stat)}>
          {stat === "RA" ? "R+A" : stat}
        </FilterPill>
      ))}
      <FilterPill pressed={gradeTopOnly} onClick={onGradeTopOnly}>
        Grade A only
      </FilterPill>
    </div>
  );
}

function FilterPill({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn("min-h-8 shrink-0 rounded-full px-2.5 py-1.5 text-caption sm:min-h-0 sm:py-0.5", pressed ? "bg-accent-soft text-accent-fg" : "text-fg-muted hover:text-fg")}
    >
      {children}
    </button>
  );
}
