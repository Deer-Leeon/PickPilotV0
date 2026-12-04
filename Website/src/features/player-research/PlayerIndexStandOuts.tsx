import { StandOutList } from "@/components/ui/StandOutList";
import type { SlateGamePlayers } from "@/data/types";
import { playerIndexStandOuts } from "@/lib/research/standOuts/slate";
import { classicLinks } from "@/lib/routes";

/** What stands out across every player listed on the Props page. */
export function PlayerIndexStandOuts({ league, slate }: { league: string; slate: readonly SlateGamePlayers[] }) {
  return <StandOutList items={playerIndexStandOuts(slate, classicLinks(league))} />;
}
