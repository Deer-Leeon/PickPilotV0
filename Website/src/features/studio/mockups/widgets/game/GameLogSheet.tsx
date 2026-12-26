"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SideScroller } from "@/components/ui/SideScroller";
import { Sheet } from "@/components/ui/Sheet";
import { useSheetSide } from "@/hooks/useSheetSide";
import type { Team } from "@/data/types";
import { playNamesPlayer, type LivePlay } from "@/lib/research/studio/mockupLive";
import { filterPlayLog, type PlayLogKind } from "@/lib/research/studio/playLogSearch";
import { StudioSearchField } from "../../../shared/StudioSearchField";
import { GameTape } from "./GameTape";

type LogFilter = PlayLogKind | "him";

const FILTERS: { value: LogFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "makes", label: "Makes" },
  { value: "misses", label: "Misses" },
  { value: "scoring", label: "Scoring" },
  { value: "rebounds", label: "Rebounds" },
  { value: "him", label: "This player" },
];

/** The full tape, opened on demand. Choosing a play highlights it, or on a final moves the playhead, and closes the sheet. */
export function GameLogSheet({
  plays,
  away,
  home,
  playhead,
  playerName,
  onPick,
}: {
  plays: readonly LivePlay[];
  away: Team;
  home: Team;
  playhead: number | null;
  playerName: string;
  onPick: (order: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<LogFilter>("all");
  const [query, setQuery] = useState("");
  const side = useSheetSide("right");
  const kind = filter === "him" ? "all" : filter;
  const rows = filterPlayLog(plays, kind, query).filter((play) => filter !== "him" || playNamesPlayer(play, playerName));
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
        <div className="flex flex-col gap-2 px-4 pt-3">
          <StudioSearchField value={query} onChange={setQuery} label="Player, team, or play" />
          <SideScroller className="w-full min-w-0">
            <SegmentedControl label="Log filter" font="sans" value={filter} onChange={setFilter} options={FILTERS} />
          </SideScroller>
        </div>
        <GameTape
          plays={rows}
          away={away}
          home={home}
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
