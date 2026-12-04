import type { ReactNode } from "react";

/** The filter drawer from lg up, in the roster's place on the left, with its title row and a Done button. */
export function FilterColumn({ title, onDone, children }: { title: ReactNode; onDone: () => void; children: ReactNode }) {
  return (
    <aside aria-label="Matchup filters" className="z-20 hidden w-72 shrink-0 flex-col overflow-hidden bg-panel lg:flex xl:w-80">
      <div className="flex shrink-0 items-center justify-between gap-1.5 bg-card px-4 py-3">
        {title}
        <button
          type="button"
          onClick={onDone}
          className="shrink-0 rounded-lg bg-control px-2.5 py-1 text-label font-medium text-fg transition hover:bg-control-hover"
        >
          Done
        </button>
      </div>
      {children}
    </aside>
  );
}
