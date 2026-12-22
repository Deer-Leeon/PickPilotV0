"use client";

import type { TeamWindowProfile } from "@/data/types";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { cn } from "@/lib/cn";
import { linesSummary, teamLines } from "@/lib/research/studio/teamLines";
import { RankRow } from "./RankRow";

interface LinesSide {
  abbr: string;
  profile: TeamWindowProfile;
  color: string;
}

/** One club's offense against the other's defense, stat by stat, with a button that swaps the two. */
export function TeamLines({ offense, defense, onSwap }: { offense: LinesSide; defense: LinesSide; onSwap: () => void }) {
  const lines = teamLines(offense.profile, defense.profile);
  const summary = linesSummary(offense.abbr, defense.abbr, lines);
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:px-3");
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2 text-label">
        <SideName abbr={offense.abbr} role="offense" color={offense.color} />
        <button
          type="button"
          data-team-swap=""
          aria-label="Swap offense and defense"
          onClick={onSwap}
          className={cn("shrink-0 rounded-lg bg-inset px-2.5 py-1 text-caption font-medium text-fg-muted hover:bg-tint hover:text-fg active:bg-tint", touch)}
        >
          <span aria-hidden="true">⇄ </span>Swap
        </button>
        <SideName abbr={defense.abbr} role="defense" color={defense.color} />
      </div>
      {lines.length === 0 ? (
        <p className="text-body text-fg-muted">No matching figures for this sample.</p>
      ) : (
        <>
          <div className="space-y-3">
            {lines.map((line) => (
              <RankRow
                key={line.key}
                label={line.label}
                percent={line.percent}
                left={line.offense}
                right={line.defense}
                edge={line.edge ? { side: line.edge.side === "offense" ? "left" : "right", width: line.edge.width } : null}
                leftColor={offense.color}
                rightColor={defense.color}
              />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-label text-fg-muted">
            <Key color={offense.color}>Offensive advantage</Key>
            <Key color={defense.color}>Defensive advantage</Key>
          </div>
          {summary ? <p className="mt-3 text-center text-body text-fg-soft">{summary}</p> : null}
        </>
      )}
    </div>
  );
}

/** The club over its role, so both fit beside Swap on the narrowest card. */
function SideName({ abbr, role, color }: { abbr: string; role: "offense" | "defense"; color: string }) {
  return (
    <span className={cn("flex min-w-0 flex-col", role === "defense" ? "items-end text-right" : "items-start")}>
      <span className={cn("inline-flex items-center gap-1.5 font-semibold text-fg", role === "defense" && "flex-row-reverse")}>
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: color }} />
        {abbr}
      </span>
      <span className="text-caption text-fg-muted">{role === "offense" ? "Offense" : "Defense"}</span>
    </span>
  );
}

function Key({ color, children }: { color: string; children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}
