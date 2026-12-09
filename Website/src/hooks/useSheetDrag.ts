"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { dragOffset, releaseAction } from "@/lib/sheetDrag";

/** Movement before a press counts as a drag, in px. */
const SLOP = 6;
/** A finger held still this long before it lets go has not flicked, in ms. */
const STILL_MS = 80;
/** How long the sheet takes to slide out or settle back, in ms. */
const SETTLE_MS = 200;


interface Drag {
  startX: number;
  startY: number;
  lastY: number;
  lastTime: number;
  velocity: number;
  offset: number;
  dragging: boolean;
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Swipe down to close a bottom sheet (`lib/sheetDrag.ts` decides how far is
 * enough). The handle and title row drag with any pointer; the body drags by
 * touch, only from the top of its scroll, so it still scrolls otherwise. The
 * sheet is moved by its style directly, so a drag does not re-render.
 * Attach `sheet` to the sheet, `overlay` to the dimmed page behind it (it
 * lightens as the sheet goes down) and `body` to the scrolling body, and
 * spread `zone` on the handle and title row.
 */
export function useSheetDrag(open: boolean, onClose: () => void) {
  const sheet = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  const start = (x: number, y: number) => {
    drag.current = { startX: x, startY: y, lastY: y, lastTime: performance.now(), velocity: 0, offset: 0, dragging: false };
  };

  /** Starts the drag once the press has moved far enough, mostly downward or upward. Returns whether it is dragging. */
  const claim = (x: number, y: number, canStart: (dy: number) => boolean): boolean => {
    const state = drag.current;
    if (!state) return false;
    if (state.dragging) return true;
    const dx = x - state.startX;
    const dy = y - state.startY;
    if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return false;
    if (Math.abs(dy) <= Math.abs(dx) || !canStart(dy)) {
      drag.current = null;
      return false;
    }
    state.dragging = true;
    if (sheet.current) sheet.current.style.transition = "none";
    if (overlay.current) overlay.current.style.transition = "none";
    return true;
  };

  const follow = (y: number) => {
    const state = drag.current;
    const element = sheet.current;
    if (!state || !element) return;
    const now = performance.now();
    const step = now - state.lastTime;
    if (step > 0) state.velocity = 0.8 * ((y - state.lastY) / step) + 0.2 * state.velocity;
    state.lastY = y;
    state.lastTime = now;
    state.offset = dragOffset(y - state.startY);
    element.style.transform = `translateY(${state.offset}px)`;
    if (overlay.current) overlay.current.style.opacity = String(Math.max(0, 1 - Math.max(0, state.offset) / element.offsetHeight));
  };

  const release = () => {
    const state = drag.current;
    drag.current = null;
    const element = sheet.current;
    if (!state?.dragging || !element) return;
    const velocity = performance.now() - state.lastTime > STILL_MS ? 0 : state.velocity;
    const action = releaseAction({ offset: state.offset, velocity, height: element.offsetHeight });
    const ms = reducedMotion() ? 0 : SETTLE_MS;
    const ease = `transform ${ms}ms ease-out`;
    element.style.transition = ease;
    if (overlay.current) overlay.current.style.transition = `opacity ${ms}ms ease-out`;
    if (action === "close") {
      // Already slid out: the sheet's own exit animation must not run from the top again.
      element.dataset.dragged = "";
      if (overlay.current) overlay.current.dataset.dragged = "";
      element.style.transform = "translateY(100%)";
      if (overlay.current) overlay.current.style.opacity = "0";
      window.setTimeout(() => close.current(), ms);
      return;
    }
    element.style.transform = "";
    if (overlay.current) overlay.current.style.opacity = "";
  };

  // The body drags by touch: pointer events stop once the browser takes the gesture as a scroll.
  useEffect(() => {
    const area = body.current;
    if (!open || !area) return;
    const atTop = () => area.scrollTop <= 0;
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1 || !atTop()) return;
      start(event.touches[0].clientX, event.touches[0].clientY);
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch || !claim(touch.clientX, touch.clientY, (dy) => dy > 0 && atTop())) return;
      event.preventDefault();
      follow(touch.clientY);
    };
    const onEnd = () => release();
    area.addEventListener("touchstart", onStart, { passive: true });
    area.addEventListener("touchmove", onMove, { passive: false });
    area.addEventListener("touchend", onEnd);
    area.addEventListener("touchcancel", onEnd);
    return () => {
      area.removeEventListener("touchstart", onStart);
      area.removeEventListener("touchmove", onMove);
      area.removeEventListener("touchend", onEnd);
      area.removeEventListener("touchcancel", onEnd);
    };
  }, [open]);

  const zone = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      swallowClick.current = false;
      if (!event.isPrimary || event.button !== 0) return;
      start(event.clientX, event.clientY);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const was = drag.current?.dragging;
      if (!claim(event.clientX, event.clientY, () => true)) return;
      if (!was) event.currentTarget.setPointerCapture(event.pointerId);
      follow(event.clientY);
    },
    onPointerUp: () => {
      if (drag.current?.dragging) swallowClick.current = true;
      release();
    },
    onPointerCancel: () => release(),
    // A drag that starts on a button in the title row must not also press it.
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (!swallowClick.current) return;
      swallowClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  return { sheet, overlay, body, zone };
}
