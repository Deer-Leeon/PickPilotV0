"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameRoster } from "@/data/types";
import { cn } from "@/lib/cn";
import { Pairing } from "./LineupRows";
import { isTypingTarget } from "../shell/isTypingTarget";

interface LineupFaceOffProps {
  league: string;
  away: GameRoster;
  home: GameRoster;
  onClose: () => void;
  /** Over the court from a medium page. In the page flow under it on a phone, where the court is too short to cover. */
  placement?: "overlay" | "flow";
}

const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** The five starters, matched by position, filling the court. */
export function LineupFaceOff({ league, away, home, onClose, placement = "overlay" }: LineupFaceOffProps) {
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [leaving, setLeaving] = useState(false);
  const closing = useRef(false);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (reduced) {
      onClose();
      return;
    }
    setLeaving(true);
    window.setTimeout(onClose, 500);
  }, [onClose, reduced]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      if (event.key === "Escape") {
        if (document.querySelector("[data-hex-layer]")) return;
        close();
      }
    };
    const onPointer = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-team-hex], [data-open-lineup], [data-hex-card], [data-hex-layer], [data-lineup-faceoff], [data-duel-card]")) return;
      const court = document.querySelector("[data-matchup-court]");
      if (court?.contains(target)) return;
      close();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [close]);

  return (
    <div
      data-lineup-faceoff=""
      className={cn(
        placement === "flow"
          ? "relative flex flex-col rounded-2xl bg-inset/90 px-3 py-2 shadow-overlay backdrop-blur-sm"
          : "absolute inset-2 z-20 flex min-h-0 flex-col overflow-hidden rounded-2xl bg-inset/90 px-3 py-2 shadow-overlay backdrop-blur-sm",
        !reduced && !leaving && "animate-rise-in",
        leaving && "opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
      )}
    >
      <div className="relative mb-1 shrink-0 text-center text-body font-semibold text-fg">
        <span className="text-away">{away.team.abbr}</span>
        <span className="px-2 text-fg-muted">starters</span>
        <span className="text-good-fg">{home.team.abbr}</span>
        <button type="button" aria-label="Close" onClick={close} className="absolute top-0 right-0 px-1.5 text-body text-fg-muted transition hover:text-fg">
          ×
        </button>
      </div>
      <div className={placement === "flow" ? "flex flex-col gap-2" : "flex min-h-0 flex-1 flex-col justify-evenly gap-1"}>
        {POSITIONS.map((position, index) => {
          const awayEntry = away.starters[index];
          const homeEntry = home.starters[index];
          if (!awayEntry || !homeEntry) return null;
          return (
            <div
              key={position}
              className="min-h-0"
              style={reduced ? undefined : { animation: `rise-in 420ms ${EASE} ${80 + index * 45}ms both` }}
            >
              <Pairing
                league={league}
                position={position}
                away={awayEntry}
                home={homeEntry}
                awayOpponent={home.team.abbr}
                homeOpponent={away.team.abbr}
                stacked={placement === "flow"}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
