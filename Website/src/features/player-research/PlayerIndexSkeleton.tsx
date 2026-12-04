import { PageColumn } from "@/components/shell/PageColumn";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

/** Stand-in for the players index while the slate loads: the heading, then a game card with two columns of rows. */
export function PlayerIndexSkeleton() {
  return (
    <PageColumn role="status" aria-label="Loading player props">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      {[0, 1].map((game) => (
        <Card key={game} className="@container p-4 sm:p-5">
          <Skeleton className="mb-4 h-5 w-56" />
          <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2">
            {[0, 1].map((team) => (
              <div key={team} className="space-y-1.5">
                <Skeleton className="mb-2 h-5 w-40" />
                {[0, 1, 2, 3, 4].map((row) => (
                  <div key={row} className="flex items-center gap-2.5 rounded-xl bg-raised px-2.5 py-2">
                    <Skeleton className="size-7 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3 w-1/2" />
                      <Skeleton className="h-2.5 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      ))}
    </PageColumn>
  );
}
