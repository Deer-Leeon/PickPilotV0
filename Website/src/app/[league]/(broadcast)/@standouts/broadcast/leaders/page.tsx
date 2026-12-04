import { Suspense } from "react";
import { StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getLeaders, getSlate, getSlateDates } from "@/data/repository";
import { BroadcastLeadersStandOuts } from "@/features/broadcast/leaders/LeadersStandOuts";

type Props = PageProps<"/[league]/broadcast/leaders">;

/** Side panel for Broadcast's Leaders page: the board's rows, which the panel narrows and ranks as the board does. */
export default function BroadcastLeadersStandOutsSlot({ params }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Leaders params={params} />
    </Suspense>
  );
}

async function Leaders({ params }: Pick<Props, "params">) {
  const { league } = await params;
  const [dates, rows] = await Promise.all([getSlateDates(league), getLeaders(league)]);
  const games = (await Promise.all(dates.map(({ date }) => getSlate(league, date)))).flat();
  return <BroadcastLeadersStandOuts league={league} dates={dates} games={games} rows={rows} />;
}
