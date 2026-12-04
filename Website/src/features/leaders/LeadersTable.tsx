import { Card } from "@/components/ui/Card";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/cn";
import { explain } from "@/lib/glossary";
import type { LeaderWindow, RankedLeader } from "@/lib/research/leaders";
import { LeaderTableRow } from "./LeaderRow";

interface LeadersTableProps {
  league: string;
  leaders: readonly RankedLeader[];
  window: LeaderWindow;
}

/**
 * One column template for the header and every row, which take it over with
 * subgrid, so they always line up. It follows the page column's width, not
 * the screen's: below @3xl a row stacks in three columns, from @3xl it is one
 * line, and from @5xl the matchup gets a column of its own. The rank track is
 * auto because a row's padding comes out of the edge tracks; a fixed width
 * would leave "#10" too little room.
 */
const COLUMNS = cn(
  "grid-cols-[auto_minmax(0,1fr)_minmax(6rem,auto)] gap-x-3",
  "@3xl:grid-cols-[auto_minmax(0,1.25fr)_minmax(0,1fr)_auto_minmax(6rem,8rem)_auto_auto]",
  "@5xl:grid-cols-[auto_minmax(0,1.5fr)_auto_minmax(0,1fr)_auto_minmax(7rem,10rem)_auto_auto]",
);

/** Tonight's props and team lines ranked by hit rate over the sample: one grid, drawn once at every width. */
export function LeadersTable({ league, leaders, window }: LeadersTableProps) {
  return (
    <Card className={cn("grid py-2 shadow-xl @3xl:py-3", COLUMNS)}>
      {/* No header band and no row lines: spacing and the hover fill keep rows apart. */}
      <div className="col-span-full hidden grid-cols-subgrid items-center px-4 pb-2 text-caption text-fg-subtle @3xl:grid">
        <span>Rank</span>
        <span>Player or team</span>
        <span className="hidden @5xl:block">Matchup</span>
        <span>Prop line</span>
        <span>{window === "l5" ? "Last 5" : "Last 10"}</span>
        <span>
          <Term {...explain("HIT_RATE")} />
        </span>
        <span className="text-right">Price</span>
        <span className="text-center">
          <Term {...explain("GRADE")} />
        </span>
      </div>
      <ol className="col-span-full grid grid-cols-subgrid gap-y-1 px-1 @3xl:px-0">
        {leaders.map(({ rank, row }) => (
          <LeaderTableRow key={row.id} league={league} rank={rank} row={row} window={window} />
        ))}
      </ol>
    </Card>
  );
}
