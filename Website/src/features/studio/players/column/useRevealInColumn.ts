"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { revealTop } from "@/lib/research/broadcast/playersColumn";
import { offsetIn, scrollerOf } from "@/lib/listScroll";

/**
 * Scrolls the list, and only the list, to the expanded game and the open
 * player. While something else covers the list or sits above it, the list
 * starts at the top. Its place is kept, and given back afterwards when
 * nothing new was chosen.
 */
export function useRevealInColumn(list: RefObject<HTMLElement | null>, { gameId, playerId, covered, keep = false }: { gameId: string | null; playerId: string | null; covered: boolean; keep?: boolean }) {
  const key = `${gameId}|${playerId}`;
  const seen = useRef<{ key: string; gameId: string | null } | null>(null);
  const kept = useRef(0);

  useLayoutEffect(() => {
    const root = list.current;
    const scroller = scrollerOf(root);
    if (!root || !scroller) return;
    if (covered) {
      if (!keep) scroller.scrollTop = 0;
      return;
    }
    scroller.scrollTop = kept.current;
    const remember = () => {
      kept.current = scroller.scrollTop;
    };
    scroller.addEventListener("scroll", remember, { passive: true });

    const before = seen.current;
    seen.current = { key, gameId };
    const game = gameId ? root.querySelector<HTMLElement>(`[data-column-game="${CSS.escape(gameId)}"]`) : null;
    if (game && before?.key !== key) {
      const tile = game.querySelector<HTMLElement>("[data-column-tile]")?.offsetHeight ?? 0;
      const found = playerId ? game.querySelector<HTMLElement>(`[data-column-player="${CSS.escape(playerId)}"]`) : null;
      const row = found ? { top: offsetIn(found, scroller), bottom: offsetIn(found, scroller) + found.offsetHeight } : null;
      const top = revealTop({ scroll: scroller.scrollTop, height: scroller.clientHeight, game: offsetIn(game, scroller), tile, row });
      if (top !== null) {
        const still = !before || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        scroller.scrollTo({ top, behavior: still ? "instant" : "smooth" });
      }
    } else if (!game && before?.gameId) {
      // Collapsing far down a roster would leave the reader among later games.
      const closed = root.querySelector<HTMLElement>(`[data-column-game="${CSS.escape(before.gameId)}"]`);
      if (closed && offsetIn(closed, scroller) < scroller.scrollTop) scroller.scrollTop = offsetIn(closed, scroller);
    }
    return () => scroller.removeEventListener("scroll", remember);
  }, [list, key, gameId, playerId, covered, keep]);
}
