"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { navigationTarget, PENDING_TIMEOUT_MS, PROGRESS_DELAY_MS } from "@/lib/navPending";

export interface NavigationPending {
  /** The path and query a tapped link is loading, until the page arrives. */
  href: string | null;
  /** True once the wait has run past the delay, so a quick page never shows the line. */
  slow: boolean;
}

/**
 * The page a tapped link is opening while the current page stays on screen.
 * It is cleared when the address changes (the page arrived, or was redirected)
 * or after a long timeout. Call it once, high in the frame.
 */
export function useNavigationPending(): NavigationPending {
  const place = `${usePathname()}?${useSearchParams().toString()}`;
  const [wait, setWait] = useState<{ href: string; from: string } | null>(null);
  const [slow, setSlow] = useState(false);
  // A wait ends for good once the address moves, so coming Back to its page later does not revive it.
  const [seen, setSeen] = useState(place);
  if (seen !== place) {
    setSeen(place);
    if (wait) setWait(null);
  }
  const pending = wait && wait.from === place ? wait.href : null;

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const href = navigationTarget(event, { href: anchor.href, target: anchor.target, download: anchor.hasAttribute("download") }, window.location);
      if (href) setWait({ href, from: `${window.location.pathname}?${new URLSearchParams(window.location.search).toString()}` });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!pending) return;
    const showLine = window.setTimeout(() => setSlow(true), PROGRESS_DELAY_MS);
    const giveUp = window.setTimeout(() => setWait(null), PENDING_TIMEOUT_MS);
    return () => {
      window.clearTimeout(showLine);
      window.clearTimeout(giveUp);
      setSlow(false);
    };
  }, [pending]);

  return { href: pending, slow: pending !== null && slow };
}
