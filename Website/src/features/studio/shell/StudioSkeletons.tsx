import { Skeleton } from "@/components/ui/Skeleton";

/** The frame while the league loads: header, rail and tab bar shades with an empty page. */
export function StudioFrameSkeleton() {
  return (
    <div className="flex h-full flex-col bg-canvas">
      <div className="h-14 shrink-0 border-b border-border bg-panel" />
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-16 shrink-0 border-r border-border bg-panel md:block" />
        <StudioPageSkeleton />
      </div>
      <div className="h-14 shrink-0 border-t border-border bg-panel md:hidden" />
    </div>
  );
}

/** The Players page while it loads: the roster column (a picker row below 1024px), then the player header, the prop card and the breakdown. */
export function StudioPlayersSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <Skeleton className="mx-4 mt-3 h-8 w-64 max-w-full sm:mx-6" />
      <div className="flex min-h-0 flex-1 flex-row">
        <Skeleton className="my-3 ml-3 hidden w-52 shrink-0 rounded-xl lg:block" />
        <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 pt-3 pb-4 sm:px-6">
          <Skeleton className="h-14 w-full rounded-xl lg:hidden" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/** A page's content while its data loads. The frame around it stays. */
export function StudioPageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 px-4 py-3 sm:px-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-10 w-80 max-w-full" />
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-xl" />
    </div>
  );
}
