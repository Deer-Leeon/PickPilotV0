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

/** A page's content while the frame's own data loads. The frame around it stays. */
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
