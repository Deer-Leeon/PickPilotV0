"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { clampZoom, frameCentre, panZoom, WHOLE_MAP, zoomAround, ZOOM_STEP, type MapZoom, type ZoomFrame } from "@/lib/map/zoom";

/** A finger or the pointer that moves further than this is dragging the map, and its tap does not choose anything. */
const DRAG_PX = 6;

/** Converts a point on screen into the map's own units, which the zoom works in. */
function toMap(svg: SVGSVGElement, clientX: number, clientY: number) {
  const matrix = svg.getScreenCTM()?.inverse();
  if (!matrix) return { x: clientX, y: clientY };
  const point = new DOMPoint(clientX, clientY).matrixTransform(matrix);
  return { x: point.x, y: point.y };
}

/** The drawing's size and the part of it the screen shows, letterboxing included. */
function frameOf(svg: SVGSVGElement, width: number, height: number): ZoomFrame {
  const box = svg.getBoundingClientRect();
  const topLeft = toMap(svg, box.left, box.top);
  const bottomRight = toMap(svg, box.right, box.bottom);
  return { width, height, visible: { x0: topLeft.x, y0: topLeft.y, x1: bottomRight.x, y1: bottomRight.y } };
}

/**
 * Pinch, drag, the wheel and a trackpad's pinch zoom and move the map. A drag
 * swallows the tap that ends it, so moving the map never chooses a game.
 * `enabled` false leaves the map as a still picture.
 */
export function useMapZoom(svgRef: RefObject<SVGSVGElement | null>, size: { width: number; height: number }, enabled: boolean) {
  const [view, setView] = useState<MapZoom>(WHOLE_MAP);
  const viewRef = useRef(view);
  const { width, height } = size;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !enabled) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let travelled = 0;
    let dragged = false;
    let frame = 0;

    const apply = (next: MapZoom) => {
      viewRef.current = next;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setView(next));
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        travelled = 0;
        dragged = false;
      }
    };

    const onMove = (event: PointerEvent) => {
      const before = pointers.get(event.pointerId);
      if (!before) return;
      const now = { x: event.clientX, y: event.clientY };
      const map = frameOf(svg, width, height);
      if (pointers.size >= 2) {
        const [other] = [...pointers].filter(([id]) => id !== event.pointerId).map(([, point]) => point);
        const spread = Math.hypot(before.x - other.x, before.y - other.y);
        const nextSpread = Math.hypot(now.x - other.x, now.y - other.y);
        const mid = toMap(svg, (now.x + other.x) / 2, (now.y + other.y) / 2);
        const lastMid = toMap(svg, (before.x + other.x) / 2, (before.y + other.y) / 2);
        const moved = panZoom(viewRef.current, mid.x - lastMid.x, mid.y - lastMid.y, map);
        apply(spread > 0 ? zoomAround(moved, mid, nextSpread / spread, map) : moved);
        dragged = true;
      } else {
        travelled += Math.hypot(now.x - before.x, now.y - before.y);
        if (travelled > DRAG_PX) dragged = true;
        if (dragged) {
          const from = toMap(svg, before.x, before.y);
          const to = toMap(svg, now.x, now.y);
          apply(panZoom(viewRef.current, to.x - from.x, to.y - from.y, map));
        }
      }
      pointers.set(event.pointerId, now);
    };

    const onUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
    };

    // The tap that ends a drag would otherwise choose whatever is under it.
    const onClick = (event: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      event.stopPropagation();
      event.preventDefault();
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      // A trackpad's pinch arrives as a wheel with Ctrl held, in much smaller steps.
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.002));
      apply(zoomAround(viewRef.current, toMap(svg, event.clientX, event.clientY), factor, frameOf(svg, width, height)));
    };

    // Safari's own pinch would zoom the whole page instead of the map.
    const onGesture = (event: Event) => event.preventDefault();

    const onResize = () => apply(clampZoom(viewRef.current, frameOf(svg, width, height)));
    const resize = new ResizeObserver(onResize);
    resize.observe(svg);

    svg.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    svg.addEventListener("click", onClick, true);
    svg.addEventListener("wheel", onWheel, { passive: false });
    svg.addEventListener("gesturestart", onGesture);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      svg.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      svg.removeEventListener("click", onClick, true);
      svg.removeEventListener("wheel", onWheel);
      svg.removeEventListener("gesturestart", onGesture);
    };
  }, [svgRef, enabled, width, height]);

  /** The zoom buttons: in or out around the middle of what the screen shows. */
  const zoomBy = (factor: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const map = frameOf(svg, width, height);
    const next = zoomAround(viewRef.current, frameCentre(map), factor, map);
    viewRef.current = next;
    setView(next);
  };

  const reset = () => {
    viewRef.current = WHOLE_MAP;
    setView(WHOLE_MAP);
  };

  return { view, zoomIn: () => zoomBy(ZOOM_STEP), zoomOut: () => zoomBy(1 / ZOOM_STEP), reset };
}
