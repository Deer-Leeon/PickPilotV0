"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { cn } from "@/lib/cn";
import type { LivePlay } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";

type PlayListView = "latest" | "all";

function scoreOf(play: LivePlay): string {
  if (play.awayScore === null && play.homeScore === null) return "";
  return `${play.awayScore ?? "—"}–${play.homeScore ?? "—"}`;
}

function PlayRow({
  play,
  selected,
  onPick,
}: {
  play: LivePlay;
  selected: boolean;
  onPick: (order: number) => void;
}) {
  const score = scoreOf(play);
  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(play.order)}
        className={cn(
          "tap-target flex w-full max-sm:min-h-11 items-start gap-2 rounded-lg px-2 py-1.5 text-left",
          selected ? "bg-selected text-selected-fg" : "bg-raised text-fg hover:bg-tint active:bg-tint",
        )}
      >
        <span data-fit className="w-12 shrink-0 text-caption tabular-nums text-fg-muted">
          {play.clock ?? "—"}
        </span>
        <span data-fit className="w-10 shrink-0 text-caption font-medium">
          {play.team ?? "—"}
        </span>
        <span className="min-w-0 flex-1 wrap-break-word text-body">{play.text}</span>
        {score ? (
          <span data-fit className="shrink-0 text-caption tabular-nums text-fg-muted">
            {score}
          </span>
        ) : null}
      </button>
    </li>
  );
}

/** The last plays of every kind, newest first. All plays lists every play up to the playhead. Choosing one moves the playhead. */
export function GameLastScores({
  latest,
  all,
  playhead,
  onPick,
}: {
  latest: readonly LivePlay[];
  all: readonly LivePlay[];
  playhead: number | null;
  onPick: (order: number) => void;
}) {
  const [view, setView] = useState<PlayListView>("latest");
  const plays = view === "all" ? all : latest;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={fieldLabel}>Latest plays</p>
        <SegmentedControl
          label="Play list"
          options={[
            { value: "latest", label: "Latest" },
            { value: "all", label: "All plays" },
          ]}
          value={view}
          onChange={setView}
          size="sm"
        />
      </div>
      {plays.length === 0 ? (
        <p className="mt-2 text-body text-fg-muted">No plays yet.</p>
      ) : (
        <ol className={cn("mt-2 flex flex-col gap-1", view === "all" && "max-h-80 overflow-y-auto")}>
          {plays.map((play) => (
            <PlayRow key={play.order} play={play} selected={play.order === playhead} onPick={onPick} />
          ))}
        </ol>
      )}
    </div>
  );
}
