import type { ReactNode } from "react";
import { DEFAULT_LEAGUE } from "@/lib/routes";

/** Leagues built ahead of time. The original app declares the same list. */
export function generateStaticParams() {
  return [{ league: DEFAULT_LEAGUE }];
}

/**
 * The broadcast section has no app shell. The matchup fills the screen,
 * edge to edge, with no rail and no side panel.
 */
export default function BroadcastLayout({ children }: { children: ReactNode }) {
  return <div className="h-dvh overflow-hidden bg-charcoal">{children}</div>;
}
