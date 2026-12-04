import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import { LEADER_FILTERS, LEADER_FILTER_LABELS, type LeaderFilter } from "@/lib/research/leaders";

interface CategoryFilterProps {
  value: LeaderFilter;
  onChange: (filter: LeaderFilter) => void;
  className?: string;
}

/** Category pills above the leaders board. Where they do not fit they scroll sideways and fade at the edge. */
export function CategoryFilter({ value, onChange, className }: CategoryFilterProps) {
  return (
    <SideScroller className={cn("max-w-full rounded-xl bg-card", className)}>
      <div role="radiogroup" aria-label="Category" className="flex w-max items-center gap-1.5 p-1">
        {LEADER_FILTERS.map((filter) => {
          const active = filter === value;
          return (
            <button
              key={filter}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(filter)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-label font-medium transition",
                active ? "bg-highlight font-semibold text-highlight-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              {LEADER_FILTER_LABELS[filter]}
            </button>
          );
        })}
      </div>
    </SideScroller>
  );
}
