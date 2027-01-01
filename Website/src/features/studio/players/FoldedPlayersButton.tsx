import { InjuryCounts } from "@/components/research/InjuryMark";
import { ShowMoreButton } from "@/components/ui/ShowMoreButton";
import { foldedLabel, foldedMarks } from "@/lib/research/broadcast/columnRoster";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";

/** Opens the players without lines. While closed it counts those with an injury mark. */
export function FoldedPlayersButton({ open, folded, controls, onToggle, className }: { open: boolean; folded: readonly BoardRow[]; controls: string; onToggle: () => void; className?: string }) {
  return <ShowMoreButton open={open} folded={folded.length} label={foldedLabel(folded.length)} note={<InjuryCounts counts={foldedMarks(folded)} />} controls={controls} onToggle={onToggle} className={className} />;
}
