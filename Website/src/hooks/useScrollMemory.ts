"use client";

import { useEffect, useRef, type RefObject } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { pagePlace } from "@/lib/navPending";
import { parseScrollStore, recalledScroll, rememberScroll, scrollKey } from "@/lib/scrollMemory";

const STORAGE_KEY = "pickpilot.scroll";

/** True from Back or Forward until the next tap, which is what opens a page fresh. */
let traversal = false;

/**
 * Notes whether the page is arriving by Back or Forward. Call it once, high in
 * the frame, before any page that uses `useScrollMemory` mounts.
 */
export function useHistoryTraversal() {
  useEffect(() => {
    const onPop = () => {
      traversal = true;
    };
    const onTap = () => {
      traversal = false;
    };
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onTap, true);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onTap, true);
    };
  }, []);
}

function readStore() {
  try {
    return parseScrollStore(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return {};
  }
}

function writeStore(store: ReturnType<typeof readStore>) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // A full or blocked storage only costs the memory.
  }
}

/**
 * Keeps a page scroller's position for the tab's session. Back or Forward to
 * the page puts it where it was, and so does showing again a page that was
 * kept hidden (a tab already visited); a fresh visit starts at the top. The
 * scroller is also marked as the page's, so tapping the current tab can find it.
 */
export function useScrollMemory(ref: RefObject<HTMLElement | null>, scroller = "page") {
  const place = `${usePathname()}?${useSearchParams().toString()}`;
  // The place this scroller last showed. It outlives the page being hidden, so the same place again means the page is shown again.
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const shownAgain = shown.current === place;
    shown.current = place;
    const key = scrollKey(pagePlace(window.location), scroller);
    const top = traversal || shownAgain ? recalledScroll(readStore(), key) : null;
    // WebKit drops a hidden element's scroll position and reports the drop as a scroll, so the position is set again a frame later and nothing is saved until then.
    let restoring = top !== null;
    let restore = 0;
    if (top !== null) {
      element.scrollTop = top;
      restore = requestAnimationFrame(() => {
        element.scrollTop = top;
        restoring = false;
      });
    }
    let frame = 0;
    const onScroll = () => {
      if (restoring) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => writeStore(rememberScroll(readStore(), key, element.scrollTop)));
    };
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(restore);
      cancelAnimationFrame(frame);
      element.removeEventListener("scroll", onScroll);
    };
  }, [ref, scroller, place]);
}

/** Scrolls every page scroller in view back to the top, as tapping the open tab does in an app. */
export function scrollPageToTop() {
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const element of document.querySelectorAll<HTMLElement>("[data-page-scroller]")) {
    if (element.getClientRects().length) element.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
  }
}
