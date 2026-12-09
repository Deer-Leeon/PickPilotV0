import { Skeleton } from "@/components/ui/Skeleton";

/** The frame while the league loads: header, rail and tab bar shades with an empty page. */
export function StudioFrameSkeleton() {
  return (
    <div className="flex h-full flex-col bg-canvas">
      <div className="box-content h-14 shrink-0 border-b border-border bg-panel pt-safe" />
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-16 shrink-0 border-r border-border bg-panel md:block" />
        <StudioPageSkeleton />
      </div>
      <div className="shrink-0 border-t border-border bg-panel pb-safe md:hidden">
        <div className="h-14" />
      </div>
    </div>
  );
}

/** A page's content while the frame's own data loads. The frame around it stays. */
export function StudioPageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 px-4 pb-3 sm:px-6">
      <div className="flex h-11 shrink-0 items-center">
        <Skeleton className="h-8 w-64 max-w-full" />
      </div>
      <Skeleton className="h-10 w-80 max-w-full" />
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-xl" />
    </div>
  );
}
