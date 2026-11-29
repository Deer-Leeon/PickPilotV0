"use client";

import { useEffect } from "react";
import { GradeBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { leaderWindowRecord, type LeaderWindow, type RankedLeader } from "@/lib/research/leaders";
import { LeaderMark, LeaderOpen, LeaderRate, LeaderSlipButton, LeaderStreak, leaderBadge } from "./BroadcastLeaderBits";

/** The same ranked list as the podium, one row per leader. */
export function BroadcastLeadersTable({
  league,
  leaders,
  games,
  window,
  activeId,
}: {
  league: string;
  leaders: readonly RankedLeader[];
  games: readonly { id: string; label: string }[];
  window: LeaderWindow;
  activeId: string | null;
}) {
  useEffect(() => {
    if (!activeId) return;
    document.getElementById(`leader-row-${activeId}`)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-[#1F2633] bg-[#0E1117]">
      <div className="min-h-0 flex-1 overflow-x-auto overflow-y-auto">
        <table className="w-full min-w-[880px] border-separate border-spacing-0 text-left text-xs">
          <thead className="sticky top-0 z-10 bg-[#0E1117]">
            <tr>
              {["Rank", "Player / Team", "Matchup", "Prop / Line", "Last 5", "Hit rate", "Grade", "Slip"].map((label) => (
                <th key={label} className="sticky top-0 z-10 h-9 border-b border-[#1F2633] bg-[#0E1117] px-3 text-left font-mono text-[10px] font-normal tracking-[0.12em] text-warm-muted uppercase">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leaders.map(({ rank, row }) => {
              const badge = leaderBadge(row);
              const matchup = row.kind === "team" && row.matchupLabel !== "Game total"
                ? games.find((game) => game.id === row.gameId)?.label ?? row.matchupLabel
                : row.matchupLabel;
              return (
              <tr id={`leader-row-${row.id}`} key={row.id} className={cn("h-9", row.id === activeId && "bg-amber-500/10 shadow-[inset_3px_0_0_#F59E0B]")}>
                <td className="px-3 font-mono text-warm-muted">#{rank}</td>
                <td className="px-3">
                  <span className="flex items-center gap-2">
                    <LeaderMark row={row} />
                    <span className="truncate font-medium text-white">
                      {row.name}
                      {badge ? <span className="font-normal text-warm-muted"> {badge}</span> : null}
                    </span>
                  </span>
                </td>
                <td className="px-3 font-mono whitespace-nowrap text-warm-muted">{matchup}</td>
                <td className="px-3 whitespace-nowrap text-warm">{row.propLabel}</td>
                <td className="px-3"><LeaderStreak results={row.lastFive} /></td>
                <td className="px-3">{leaderWindowRecord(row, window) ? <LeaderRate row={row} window={window} /> : null}</td>
                <td className="px-3">{row.grade ? <GradeBadge grade={row.grade} /> : null}</td>
                <td className="px-3">
                  <span className="flex items-center gap-1">
                    <LeaderSlipButton league={league} row={row} variant="line" />
                    <LeaderOpen league={league} row={row} />
                  </span>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
