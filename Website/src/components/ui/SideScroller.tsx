"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useScrollFades } from "./useScrollFades";

/** Within this many pixels of the right-hand end counts as at the end. */
const END_SLACK = 1;

/**
 * A row that scrolls sideways once its content is wider than the room it has.
 * It opens at its `start` or `end` and goes back there when `resetKey`
 * changes. The side with more to show fades softly into the background.
 * With `holdEnd`, a row resting at its end stays there when its box resizes
 * (a drawer or side panel opening beside it). With `fadeStart` off only the
 * end fades, for a table whose pinned first column covers the start.
 */
export function SideScroller({
  start = "start",
  resetKey,
  holdEnd = false,
  fadeStart = true,
  className,
  style,
  children,
}: {
  start?: "start" | "end";
  resetKey?: string;
  holdEnd?: boolean;
  fadeStart?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { update, fades } = useScrollFades(ref, { fadeStart });

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.scrollLeft = start === "end" ? element.scrollWidth : 0;
    update();
  }, [resetKey, start, update]);

  useEffect(() => {
    const element = ref.current;
    if (!holdEnd || !element) return;
    let atEnd = false;
    const track = () => {
      atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - END_SLACK;
    };
    track();
    const observer = new ResizeObserver(() => {
      if (atEnd) element.scrollLeft = element.scrollWidth;
      update();
    });
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    element.addEventListener("scroll", track, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", track);
    };
  }, [holdEnd, update]);

  return (
    <div ref={ref} onScroll={update} style={style} className={cn("no-scrollbar overflow-x-auto", fades, className)}>
      {children}
    </div>
  );
}
