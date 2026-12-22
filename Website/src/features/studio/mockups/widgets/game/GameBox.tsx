"use client";

import { useState } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import { effectiveFgPct, trueShootingPct } from "@/lib/research/studio/boxAdvanced";
import { boxGroups, type LiveRosters } from "@/lib/research/studio/liveSummary";
import { namesMatch, type LiveBoxRow } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";

function pair(made: number | null, attempted: number | null): string {
  if (made === null || attempted === null) return "—";
  return `${made}-${attempted}`;
}

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

function minutes(value: number | null): string {
  return value === null ? "—" : value.toFixed(1);
}

function margin(value: number | null): string {
  if (value === null) return "—";
  return value > 0 ? `+${value}` : String(value);
}

function rate(value: number | null): string {
  return value === null ? "—" : `${(value * 100).toFixed(1)}%`;
}

const BOX_COLUMNS = ["MIN", "PTS", "FG", "3PT", "FT", "REB", "AST", "STL", "BLK", "TOV"] as const;
const ADVANCED_COLUMNS = ["MIN", "+/-", "eFG%", "TS%"] as const;

type BoxView = "box" | "advanced";

/**
 * One club's box at a time, its saved starters then its bench, as of the
 * playhead. The club switch opens on the selected player's club. Advanced
 * shows plus-minus, eFG% and TS% from the same plays. Minutes are counted
 * from the substitutions up to the playhead.
 */
export function GameBox({
  rows,
  rosters,
  headshots,
  playerName,
  away,
  home,
  club,
  onClub,
}: {
  rows: readonly LiveBoxRow[];
  rosters: LiveRosters | null;
  headshots: readonly { name: string; headshotKey: string | null }[];
  playerName: string;
  away: string;
  home: string;
  /** The club shown. */
  club: "away" | "home";
  onClub: (side: "away" | "home") => void;
}) {
  const [view, setView] = useState<BoxView>("box");
  const abbr = club === "away" ? away : home;
  const groups = boxGroups(rows, rosters, club, abbr);
  const columns = view === "advanced" ? ADVANCED_COLUMNS : BOX_COLUMNS;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={fieldLabel}>Box score</p>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Box score view"
            options={[
              { value: "box", label: "Box" },
              { value: "advanced", label: "Advanced" },
            ]}
            value={view}
            onChange={setView}
            size="sm"
          />
          <SegmentedControl
            label="Box score club"
            options={[
              { value: "away", label: away },
              { value: "home", label: home },
            ]}
            value={club}
            onChange={onClub}
            size="sm"
          />
        </div>
      </div>
      {groups.starters ? (
        <BoxGroup label="Starters" rows={groups.starters} headshots={headshots} playerName={playerName} columns={columns} view={view} empty={`${abbr} has no saved starters.`} />
      ) : (
        <p className="text-body text-fg-muted">Starters were not saved for this game.</p>
      )}
      <BoxGroup
        label={groups.starters ? "Bench" : "Players"}
        rows={groups.bench}
        headshots={headshots}
        playerName={playerName}
        columns={columns}
        view={view}
        empty="No bench player named on these plays yet."
      />
    </div>
  );
}

function BoxGroup({
  label,
  rows,
  headshots,
  playerName,
  columns,
  view,
  empty,
}: {
  label: string;
  rows: readonly LiveBoxRow[];
  headshots: readonly { name: string; headshotKey: string | null }[];
  playerName: string;
  columns: readonly string[];
  view: BoxView;
  empty: string;
}) {
  return (
    <div>
      <p className={fieldLabel}>{label}</p>
      {rows.length === 0 ? (
        <p className="mt-2 text-body text-fg-muted">{empty}</p>
      ) : (
        <SideScroller className="mt-2">
          <table className={cn("w-full table-fixed border-separate border-spacing-y-1 text-caption", view === "advanced" ? "min-w-[22rem]" : "min-w-[36rem]")}>
            <colgroup>
              <col className={view === "advanced" ? "w-[46%]" : "w-[34%]"} />
            </colgroup>
            <thead>
              <tr className={fieldLabel}>
                <th className="pr-2 text-left font-medium">Player</th>
                {columns.map((column) => (
                  <th key={column} className="px-1 text-center font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const selected = namesMatch(row.name, playerName);
                const face = headshots.find((entry) => namesMatch(entry.name, row.name))?.headshotKey ?? null;
                const cells =
                  view === "advanced"
                    ? [minutes(row.min), margin(row.plusMinus), rate(effectiveFgPct(row)), rate(trueShootingPct(row))]
                    : [minutes(row.min), shown(row.pts), pair(row.fgm, row.fga), pair(row.fg3m, row.fg3a), pair(row.ftm, row.fta), shown(row.reb), shown(row.ast), shown(row.stl), shown(row.blk), shown(row.tov)];
                return (
                  <tr key={row.name} className={cn(selected ? "bg-selected text-selected-fg" : "bg-raised text-fg")}>
                    <td data-fit className="rounded-l-lg px-2 py-1.5 text-label font-medium">
                      <span className="flex min-w-0 items-center gap-2">
                        <PlayerAvatar name={row.name} headshotKey={face} className="size-6" />
                        <span className="min-w-0 wrap-break-word">{row.name}</span>
                      </span>
                    </td>
                    {cells.map((cell, index) => (
                      <td
                        key={columns[index]}
                        data-fit
                        className={index === cells.length - 1 ? "rounded-r-lg px-2 py-1.5 text-center tabular-nums" : "px-1 py-1.5 text-center tabular-nums"}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </SideScroller>
      )}
    </div>
  );
}
