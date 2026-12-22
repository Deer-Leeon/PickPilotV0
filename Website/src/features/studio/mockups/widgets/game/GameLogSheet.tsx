"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Sheet } from "@/components/ui/Sheet";
import { useSheetSide } from "@/hooks/useSheetSide";
import { playNamesPlayer, type LivePlay } from "@/lib/research/studio/mockupLive";
import { GameTape } from "./GameTape";

type LogFilter = "all" | "scoring" | "him";

const FILTERS: { value: LogFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "scoring", label: "Scoring" },
  { value: "him", label: "This player" },
];

/** The full tape, opened on demand. Choosing a play moves the playhead and closes the sheet. */
export function GameLogSheet({
  plays,
  playhead,
  playerName,
  onPick,
}: {
  plays: readonly LivePlay[];
  playhead: number | null;
  playerName: string;
  onPick: (order: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<LogFilter>("all");
  const side = useSheetSide("right");
  const rows = plays.filter((play) => {
    if (filter === "scoring") return play.scoring;
    if (filter === "him") return playNamesPlayer(play, playerName);
    return true;
  });
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="tap-target max-sm:min-h-11 self-start rounded-full bg-raised px-3 text-label font-medium text-fg hover:bg-tint active:bg-tint"
      >
        Game log
      </button>
      <Sheet open={open} onOpenChange={setOpen} title="Game log" side={side} size="tall">
        <div className="px-4 pt-3">
          <SegmentedControl label="Log filter" font="sans" value={filter} onChange={setFilter} options={FILTERS} />
        </div>
        <GameTape
          plays={rows}
          playhead={playhead}
          onPick={(order) => {
            onPick(order);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}
