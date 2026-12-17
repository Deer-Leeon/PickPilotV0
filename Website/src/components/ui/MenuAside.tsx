"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePortalContainer } from "./ThemeScope";

const ASIDE_WIDTH = 288;
const ASIDE_GAP = 8;
const ASIDE_MARGIN = 12;

/** How tall the card's games want to be, apart from the height it was given. */
function slateHeight(menuHeight: number, preview: Element | null): number {
  const list = preview?.querySelector("ul");
  if (!(preview instanceof HTMLElement) || !list) return menuHeight;
  const rows = [...list.children].reduce((sum, row) => sum + (row instanceof HTMLElement ? row.offsetHeight : 0), 0);
  const style = getComputedStyle(list);
  const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  return Math.ceil(preview.clientHeight - list.clientHeight + pad + rows) + 1;
}

/** Hangs a card off the desktop menu, on the side that stays on screen. A long night grows down to the window. */
export function MenuAside({ anchorId, children }: { anchorId: string; children: ReactNode }) {
  const container = usePortalContainer();
  const portalRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ top: number; left: number; height: number } | null>(null);
  useLayoutEffect(() => {
    let frame = 0;
    let frames = 0;
    let observer: MutationObserver | null = null;
    const place = () => {
      const node = document.getElementById(anchorId);
      const rect = node?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        const top = rect.top;
        const menuHeight = rect.height;
        const maxHeight = Math.max(menuHeight, window.innerHeight - top - ASIDE_MARGIN);
        const preview = portalRef.current?.querySelector("[data-slate-preview]") ?? null;
        const height = Math.min(maxHeight, Math.max(menuHeight, slateHeight(menuHeight, preview)));
        const left = rect.right + ASIDE_GAP + ASIDE_WIDTH <= window.innerWidth - ASIDE_MARGIN ? rect.right + ASIDE_GAP : Math.max(ASIDE_MARGIN, rect.left - ASIDE_GAP - ASIDE_WIDTH);
        setBox((current) => (current && current.top === top && current.left === left && current.height === height ? current : { top, left, height }));
        const host = portalRef.current;
        if (host && !observer) {
          observer = new MutationObserver(place);
          observer.observe(host, { childList: true, subtree: true, characterData: true });
        }
      }
      // The menu's position settles a moment after it opens.
      if (frames < 20) {
        frames += 1;
        frame = requestAnimationFrame(place);
      }
    };
    place();
    const settle = () => {
      frames = 0;
      cancelAnimationFrame(frame);
      place();
    };
    window.addEventListener("resize", settle);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", settle);
    };
  }, [anchorId]);
  if (!box) return null;
  return createPortal(
    <div ref={portalRef} className="fixed z-50 w-[18rem]" style={{ top: box.top, left: box.left, height: box.height }}>
      {children}
    </div>,
    container ?? document.body,
  );
}
