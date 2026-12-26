"use client";

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { activeSection } from "@/lib/activeSection";

/** How far below the header a section's top may sit and still count as the one being read. */
const READING_GAP = 24;
/** The room a jump leaves between the header and the section's top. */
const LANDING_GAP = 12;
/** Where `scrollend` never fires (no movement, older browsers), the spy listens again after this. */
const JUMP_MS = 1000;

interface SectionSpyOptions<T extends string> {
  /** The scroll area the sections sit in. */
  container: RefObject<HTMLElement | null>;
  /** A sticky header inside that area, which covers its top. Leave out when the header sits above the area. */
  header?: RefObject<HTMLElement | null>;
  /** Section ids in page order. */
  ids: readonly T[];
  /** The element id each section is rendered with. */
  elementId: (id: T) => string;
  /** Called when the reader scrolls into another section or jumps to one. Not called for the first reading. */
  onChange?: (id: T) => void;
}

/**
 * Follows which section of a scroll area is being read, and jumps to one so
 * it starts just under a sticky header. While a jump is under way the spy
 * holds the chosen section, so the shortcut does not flicker through the
 * sections it passes.
 */
export function useSectionSpy<T extends string>({ container, header, ids, elementId, onChange }: SectionSpyOptions<T>) {
  const [active, setActive] = useState<T | null>(ids[0] ?? null);
  const shown = useRef<T | null>(ids[0] ?? null);
  const jump = useRef(0);
  // A jump to the last section can end at the bottom before that section reaches the reading line. Keep it until the reader scrolls up.
  const pinned = useRef<T | null>(null);
  const show = (id: T) => {
    setActive(id);
    if (shown.current === id) return;
    shown.current = id;
    onChange?.(id);
  };

  /** The section whose top is just under the sticky header. */
  const read = (): T | null => {
    const box = container.current;
    if (!box) return null;
    const top = box.getBoundingClientRect().top;
    const covered = header?.current ? header.current.getBoundingClientRect().bottom - top : 0;
    const sections = ids.flatMap((id) => {
      const element = document.getElementById(elementId(id));
      return element ? [{ id, top: element.getBoundingClientRect().top - top }] : [];
    });
    const atBottom = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    return activeSection(sections, covered + READING_GAP, atBottom);
  };

  const measure = useEffectEvent(() => {
    if (jump.current !== 0) return;
    const box = container.current;
    const atBottom = !!box && box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    if (pinned.current) {
      if (atBottom && pinned.current === ids[ids.length - 1]) return;
      pinned.current = null;
    }
    const now = read();
    if (now) show(now);
  });

  // The first reading names where the page already is, so it is not reported as a change.
  const settle = useEffectEvent(() => {
    if (jump.current !== 0) return;
    const now = read();
    if (!now) return;
    shown.current = now;
    setActive(now);
  });

  useEffect(() => {
    const box = container.current;
    if (!box) return;
    let frame = requestAnimationFrame(() => settle());
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => measure());
    };
    box.addEventListener("scroll", onScroll, { passive: true });
    const resize = new ResizeObserver(onScroll);
    resize.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener("scroll", onScroll);
      resize.disconnect();
    };
  }, [container, ids]);

  /** Scrolls the section to just under the header. The first section goes back to the very top. */
  const scrollTo = (id: T, behavior: "smooth" | "auto" = "smooth") => {
    if (id !== pinned.current) pinned.current = null;
    const box = container.current;
    const element = document.getElementById(elementId(id));
    if (!box || !element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const covered = header?.current?.offsetHeight ?? 0;
    const target =
      id === ids[0] ? 0 : box.scrollTop + element.getBoundingClientRect().top - box.getBoundingClientRect().top - covered - LANDING_GAP;
    const token = jump.current + 1;
    jump.current = token;
    show(id);
    // Not measured on landing: a short last section may leave the page at its end, which would name the section below.
    // The scroll event's reading is already queued, so the guard stays up through that frame.
    const done = () => {
      if (jump.current !== token) return;
      const area = container.current;
      const atBottom = !!area && area.scrollTop > 0 && area.scrollTop + area.clientHeight >= area.scrollHeight - 2;
      if (atBottom && id === ids[ids.length - 1]) pinned.current = id;
      requestAnimationFrame(() => {
        if (jump.current === token) jump.current = 0;
      });
    };
    box.addEventListener("scrollend", done, { once: true });
    window.setTimeout(done, JUMP_MS);
    box.scrollTo({ top: Math.max(0, target), behavior: reduced ? "auto" : behavior });
  };

  return { active, scrollTo, read };
}
