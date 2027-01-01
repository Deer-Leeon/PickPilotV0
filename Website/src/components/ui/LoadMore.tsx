"use client";

import { useEffect, useRef } from "react";
import { scrollerOf } from "@/lib/listScroll";
import { Button } from "./Button";

/** How far ahead of the end the next rows are drawn. */
const AHEAD = "800px 0px";

/** The end of a list drawn in batches. The next batch comes as it nears the screen, or on a press. */
export function LoadMore({ drawn, onMore }: { /** How many rows are drawn. A change watches again. */ drawn: number; onMore: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mark = end.current;
    if (!mark) return;
    const watch = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onMore();
    }, { root: scrollerOf(mark), rootMargin: AHEAD });
    watch.observe(mark);
    return () => watch.disconnect();
  }, [drawn, onMore]);
  return (
    <div ref={end} className="flex justify-center p-3">
      <Button onClick={onMore} className="max-sm:h-11">
        Show more
      </Button>
    </div>
  );
}
