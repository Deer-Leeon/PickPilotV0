"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { League } from "@/data/types";
import { BroadcastShell } from "./BroadcastShell";

const HOLD_LEAGUE: League = {
  id: "nba",
  name: "NBA",
  emoji: "",
  seasonLabel: "",
  seasonShortLabel: "",
  teamCount: 30,
};

function activeTab(pathname: string): "games" | "matchup" | "props" | "leaders" {
  if (pathname.includes("/broadcast/leaders")) return "leaders";
  if (pathname.includes("/broadcast/players")) return "props";
  if (pathname.includes("/broadcast/matchup")) return "matchup";
  return "games";
}

/** The shell, shown while a tab's data is still on the way. The screen never goes blank. */
export function BroadcastRouteHold() {
  const pathname = usePathname();
  return (
    <BroadcastShell league={HOLD_LEAGUE} active={activeTab(pathname)} gameId={null}>
      <div className="min-h-0 flex-1" />
    </BroadcastShell>
  );
}

/** Fades a broadcast tab in once it is ready. */
export function BroadcastEnter({ children }: { children: ReactNode }) {
  return <div className="h-full min-h-0 animate-broadcast-in">{children}</div>;
}
