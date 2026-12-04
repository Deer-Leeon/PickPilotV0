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
  /** The sticky header at the top of that area. */
  header: RefObject<HTMLElement | null>;
  /** A layer that shows under the header once `watch` has scrolled past it. */
  overlay: RefObject<HTMLElement | null>;
  /** Reported as `past` once its bottom has gone under the header. */
  watch: RefObject<HTMLElement | null>;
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
export function useSectionSpy<T extends string>({ container, header, overlay, watch, ids, elementId, onChange }: SectionSpyOptions<T>) {
  const [active, setActive] = useState<T | null>(ids[0] ?? null);
  const [past, setPast] = useState(false);
  const shown = useRef<T | null>(ids[0] ?? null);
  const jump = useRef(0);
  const show = (id: T) => {
    setActive(id);
    if (shown.current === id) return;
    shown.current = id;
    onChange?.(id);
  };

  /** Where the page is right now: the section being read, and whether `watch` is under the header. */
  const read = (): { active: T | null; past: boolean } => {
    const box = container.current;
    if (!box) return { active: null, past: false };
    const top = box.getBoundingClientRect().top;
    const headerBottom = header.current ? header.current.getBoundingClientRect().bottom - top : 0;
    const watched = watch.current;
    const isPast = watched ? watched.getBoundingClientRect().bottom - top <= headerBottom : false;
    const sections = ids.flatMap((id) => {
      const element = document.getElementById(elementId(id));
      return element ? [{ id, top: element.getBoundingClientRect().top - top }] : [];
    });
    const covered = headerBottom + (isPast ? (overlay.current?.offsetHeight ?? 0) : 0);
    const atBottom = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    return { active: activeSection(sections, covered + READING_GAP, atBottom), past: isPast };
  };

  const measure = useEffectEvent(() => {
    const now = read();
    setPast(now.past);
    if (jump.current === 0 && now.active) show(now.active);
  });

  // The first reading names where the page already is, so it is not reported as a change.
  const settle = useEffectEvent(() => {
    const now = read();
    setPast(now.past);
    if (jump.current !== 0 || !now.active) return;
    shown.current = now.active;
    setActive(now.active);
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
  }, [container]);

  /** Scrolls the section to just under the header. The first section goes back to the very top. */
  const scrollTo = (id: T, behavior: "smooth" | "auto" = "smooth") => {
    const box = container.current;
    const element = document.getElementById(elementId(id));
    if (!box || !element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const covered = (header.current?.offsetHeight ?? 0) + (overlay.current?.offsetHeight ?? 0);
    const target =
      id === ids[0] ? 0 : box.scrollTop + element.getBoundingClientRect().top - box.getBoundingClientRect().top - covered - LANDING_GAP;
    const token = jump.current + 1;
    jump.current = token;
    show(id);
    // Not measured on landing: a short last section may leave the page at its end, which would name the section below.
    const done = () => {
      if (jump.current === token) jump.current = 0;
    };
    box.addEventListener("scrollend", done, { once: true });
    window.setTimeout(done, JUMP_MS);
    box.scrollTo({ top: Math.max(0, target), behavior: reduced ? "auto" : behavior });
  };

  return { active, past, scrollTo, read };
}
