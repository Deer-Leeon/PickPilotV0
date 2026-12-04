import { Suspense } from "react";
import { StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getLeaders, getSlate, getSlateDates } from "@/data/repository";
import { StudioLeadersStandOuts } from "@/features/studio/leaders/StudioLeadersStandOuts";

type Props = PageProps<"/[league]/studio/leaders">;

/** Side panel for Studio's Leaders page: the board's posted player props, which the panel narrows and ranks as the board does. */
export default function StudioLeadersStandOutsSlot({ params }: Props) {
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
  const posted = rows.filter((row) => row.kind === "player" && row.price !== 0);
  return <StudioLeadersStandOuts league={league} dates={dates} games={games} rows={posted} />;
}
