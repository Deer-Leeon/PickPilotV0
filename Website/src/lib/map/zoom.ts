/**
 * Zooming the map. A view scales the drawing by `k` and moves it by `x`, `y`,
 * all in the map's own units. The drawing is `width` by `height` at scale 1;
 * `visible` is the part of those units the screen shows, which is larger than
 * the drawing on the side where it is letterboxed.
 */

export interface MapZoom {
  k: number;
  x: number;
  y: number;
}

export interface ZoomFrame {
  width: number;
  height: number;
  visible: { x0: number; y0: number; x1: number; y1: number };
}

export const WHOLE_MAP: MapZoom = { k: 1, x: 0, y: 0 };
export const MAX_ZOOM = 6;
/** One press of zoom in or out. */
export const ZOOM_STEP = 1.6;

/** Along one axis: the drawing covers the screen when it is larger than it, and is centred when it is smaller. */
function clampAxis(offset: number, size: number, low: number, high: number): number {
  if (size <= high - low) return (low + high) / 2 - size / 2;
  return Math.min(low, Math.max(high - size, offset));
}

/** Keeps the scale between the whole map and `MAX_ZOOM`, and the drawing on screen. */
export function clampZoom(view: MapZoom, frame: ZoomFrame): MapZoom {
  const k = Math.min(MAX_ZOOM, Math.max(1, view.k));
  const { x0, y0, x1, y1 } = frame.visible;
  return { k, x: clampAxis(view.x, frame.width * k, x0, x1), y: clampAxis(view.y, frame.height * k, y0, y1) };
}

/** Scales by `factor` around a point in map units, so the spot under the fingers or the pointer stays put. */
export function zoomAround(view: MapZoom, point: { x: number; y: number }, factor: number, frame: ZoomFrame): MapZoom {
  const k = Math.min(MAX_ZOOM, Math.max(1, view.k * factor));
  const ratio = k / view.k;
  return clampZoom({ k, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio }, frame);
}

/** Moves the drawing by a distance in map units. */
export function panZoom(view: MapZoom, dx: number, dy: number, frame: ZoomFrame): MapZoom {
  return clampZoom({ ...view, x: view.x + dx, y: view.y + dy }, frame);
}

/** The centre of what the screen shows, where the zoom buttons zoom. */
export function frameCentre(frame: ZoomFrame): { x: number; y: number } {
  const { x0, y0, x1, y1 } = frame.visible;
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

/** Where a point of the drawing lands once the view is applied. */
export function zoomedPoint(view: MapZoom, point: { x: number; y: number }): { x: number; y: number } {
  return { x: view.x + point.x * view.k, y: view.y + point.y * view.k };
}

export function isZoomed(view: MapZoom): boolean {
  return view.k > 1.001;
}
