import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { HEADER_BAND, HEADER_WIDTH, MODULES_AREA, MODULES_WIDTH, ROSTER_COLUMN } from "./playerLayout";

/**
 * Stand-in for a player page while it loads, in the page's own frame rather than PageColumn: the roster on
 * wide screens, the header band with its prop, figures and market tabs, then the chart and the module tabs.
 */
export function PlayerResearchSkeleton() {
  return (
    <div role="status" aria-label="Loading player research" className="relative flex min-w-0 flex-1 overflow-hidden">
      <div className={cn(ROSTER_COLUMN, "hidden gap-1.5 p-2.5 lg:flex")}>
        <Skeleton className="mb-2 h-4 w-40" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
          <div key={row} className="flex items-center gap-2 p-2">
            <Skeleton className="size-7 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-2.5 w-1/3" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className={HEADER_BAND}>
          <div className={cn("space-y-3 pb-3", HEADER_WIDTH)}>
            <div className="flex items-center gap-2.5 sm:gap-3.5">
              <Skeleton className="h-8 w-20 lg:hidden" />
              <Skeleton className="size-9 rounded-full sm:size-11" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-9 w-12 rounded-xl sm:w-24" />
            </div>
            <Skeleton className="h-7 w-full max-w-sm" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-6 w-full max-w-lg" />
          </div>
        </div>

        <div className={MODULES_AREA}>
          <div className={cn("space-y-5 py-4 sm:py-5", MODULES_WIDTH)}>
            <Skeleton className="h-96 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
