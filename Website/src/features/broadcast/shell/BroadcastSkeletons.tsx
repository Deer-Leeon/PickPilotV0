import { Skeleton } from "@/components/ui/Skeleton";

/** The frame while the league loads: header, rail and tab bar shades with an empty page. */
export function BroadcastFrameSkeleton() {
  return (
    <div className="flex h-full flex-col bg-canvas">
      <div className="h-14 shrink-0 border-b border-border" />
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-24 shrink-0 border-r border-border md:block" />
        <BroadcastPageSkeleton />
      </div>
      <div className="h-14 shrink-0 border-t border-border md:hidden" />
    </div>
  );
}

/** A page while its data loads: the context bar's place, then the page's. The frame around it stays. */
export function BroadcastPageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 px-3 py-3 sm:px-4">
      <Skeleton className="h-8 w-72 max-w-full" />
      <Skeleton className="min-h-0 w-full flex-1 rounded-xl" />
    </div>
  );
}
