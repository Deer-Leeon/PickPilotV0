import { describe, expect, it } from "vitest";
import { clampZoom, frameCentre, isZoomed, MAX_ZOOM, panZoom, WHOLE_MAP, zoomAround, zoomedPoint, type ZoomFrame } from "./zoom";

/** A 960 by 600 map on a phone held upright: the screen shows the full width and more height than the map has. */
const PHONE: ZoomFrame = { width: 960, height: 600, visible: { x0: 0, y0: -300, x1: 960, y1: 900 } };
/** The same map filling a wide window exactly. */
const FITTED: ZoomFrame = { width: 960, height: 600, visible: { x0: 0, y0: 0, x1: 960, y1: 600 } };

describe("map zoom", () => {
  it("keeps the spot under the fingers where it was", () => {
    const point = { x: 700, y: 200 };
    const view = zoomAround(WHOLE_MAP, point, 2, FITTED);
    expect(view.k).toBe(2);
    expect(zoomedPoint(view, point)).toEqual(point);
  });

  it("goes no further out than the whole map and no further in than the most zoom", () => {
    expect(zoomAround(WHOLE_MAP, { x: 480, y: 300 }, 0.5, FITTED)).toEqual(WHOLE_MAP);
    expect(zoomAround(WHOLE_MAP, { x: 480, y: 300 }, 100, FITTED).k).toBe(MAX_ZOOM);
  });

  it("never pulls the map's edge into the screen once it is larger than the screen", () => {
    const view = panZoom({ k: 2, x: -100, y: -100 }, 500, 500, FITTED);
    expect(view.x).toBe(0);
    expect(view.y).toBe(0);
    const far = panZoom({ k: 2, x: -100, y: -100 }, -5000, -5000, FITTED);
    expect(far.x).toBe(960 - 1920);
    expect(far.y).toBe(600 - 1200);
  });

  it("keeps the map centred along a side where it is still smaller than the screen", () => {
    expect(clampZoom({ k: 1, x: 0, y: 400 }, PHONE)).toEqual(WHOLE_MAP);
    const view = clampZoom({ k: 1.5, x: 0, y: 0 }, PHONE);
    expect(view.y).toBe(300 - 450);
    const tall = panZoom({ k: 3, x: -960, y: 0 }, 0, -10_000, PHONE);
    expect(tall.y).toBe(900 - 1800);
  });

  it("zooms the buttons around the middle of the screen, and knows the whole map is not zoomed", () => {
    expect(frameCentre(PHONE)).toEqual({ x: 480, y: 300 });
    expect(isZoomed(WHOLE_MAP)).toBe(false);
    expect(isZoomed(zoomAround(WHOLE_MAP, frameCentre(PHONE), 1.6, PHONE))).toBe(true);
  });
});
