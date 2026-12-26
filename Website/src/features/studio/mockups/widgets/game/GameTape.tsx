import type { Team } from "@/data/types";
import type { LivePlay } from "@/lib/research/studio/mockupLive";
import { GamePlayRow } from "./GamePlayRow";

/** The plays in the log, newest first. The current play is filled. */
export function GameTape({
  plays,
  away,
  home,
  playhead,
  onPick,
}: {
  plays: readonly LivePlay[];
  away: Team;
  home: Team;
  playhead: number | null;
  onPick: (order: number) => void;
}) {
  const rows = [...plays].reverse();
  if (rows.length === 0) {
    return <p className="px-4 py-3 text-body text-fg-muted">No plays on this tape.</p>;
  }
  return (
    <ol className="flex w-full min-w-0 flex-col gap-1 px-4 py-3">
      {rows.map((play) => (
        <li key={play.order} className="min-w-0">
          <GamePlayRow play={play} away={away} home={home} selected={play.order === playhead} onPick={onPick} />
        </li>
      ))}
    </ol>
  );
}
