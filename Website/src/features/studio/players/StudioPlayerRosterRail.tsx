import type { StudioRosterPlayer } from "@/lib/research/studio/studioPlayer";
import { sectionTitle } from "../shared/styles";
import { StudioRosterList } from "./StudioRosterList";

/** The night's players beside the research, from 1024px up, so the chart keeps the width. Narrower pages use `StudioPlayerPicker`. */
export function StudioPlayerRosterRail({
  players,
  playerId,
  onSelect,
}: {
  players: readonly StudioRosterPlayer[];
  playerId: string | null;
  onSelect: (playerId: string) => void;
}) {
  return (
    <aside aria-label="Tonight's players" className="my-3 ml-3 hidden w-52 shrink-0 flex-col rounded-xl bg-panel lg:flex">
      <h2 className={`${sectionTitle} px-3 pt-3.5 pb-1`}>Tonight&apos;s players</h2>
      <StudioRosterList players={players} playerId={playerId} onSelect={onSelect} className="min-h-0 flex-1 overflow-y-auto" />
    </aside>
  );
}
