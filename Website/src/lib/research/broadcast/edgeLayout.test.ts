import { describe, expect, it } from "vitest";
import { clearDots, placeEdgeLabels, placeEdgePills, separateFaces, spreadPoints } from "./edgeLayout";

describe("spreadPoints", () => {
  it("separates stacked nodes and stays put on a second pass", () => {
    const stacked = [
      { id: "b", x: 40, y: 40, gap: 4 },
      { id: "a", x: 40, y: 40, gap: 4 },
    ];
    const spread = spreadPoints(stacked);
    const a = spread.find((node) => node.id === "a");
    const b = spread.find((node) => node.id === "b");
    expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.y ?? 0) - (b?.y ?? 0))).toBeGreaterThanOrEqual(8);
    expect(spreadPoints(spread)).toEqual(spread);
  });
});

describe("placeEdgeLabels", () => {
  it("keeps the first label when the next one would cover it", () => {
    expect(placeEdgeLabels([
      { id: "a", x: 20, y: 20, text: "Hart · 82%" },
      { id: "b", x: 20, y: 20, text: "Brown · 58%" },
    ])).toEqual(["a"]);
  });

  it("puts a label on the left near the right border", () => {
    expect(placeEdgeLabels([
      { id: "a", x: 80, y: 20, text: "Davis · 80%", side: "left" },
      { id: "b", x: 80, y: 40, text: "Hart · 82%", side: "right" },
    ])).toEqual(["a", "b"]);
  });
});

describe("separateFaces", () => {
  it("keeps headshot centers at least 44px apart", () => {
    const bounds = { width: 400, height: 400, pad: 12 };
    const spread = separateFaces([
      { id: "b", x: 100, y: 100 },
      { id: "a", x: 100, y: 100 },
    ], bounds);
    const a = spread.find((node) => node.id === "a");
    const b = spread.find((node) => node.id === "b");
    expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.y ?? 0) - (b?.y ?? 0))).toBeGreaterThanOrEqual(44);
    expect(separateFaces(spread, bounds)).toEqual(spread);
  });
});

describe("clearDots", () => {
  it("pushes a dot off a face and leaves a clear dot where it is", () => {
    const bounds = { width: 400, height: 400, pad: 12 };
    const cleared = clearDots(
      [{ id: "on", x: 100, y: 100 }, { id: "far", x: 200, y: 200 }],
      [{ id: "face", x: 100, y: 100 }],
      bounds,
    );
    const on = cleared.find((dot) => dot.id === "on");
    expect(Math.hypot((on?.x ?? 0) - 100, (on?.y ?? 0) - 100)).toBeGreaterThanOrEqual(24);
    expect(cleared.find((dot) => dot.id === "far")).toEqual({ id: "far", x: 200, y: 200 });
  });
});

describe("placeEdgePills", () => {
  const bounds = { width: 500, height: 300 };
  const face = { id: "a", x: 200, y: 100 };

  it("uses the right slot, then the left slot when the right one is blocked", () => {
    expect(placeEdgePills([face], [face], [], bounds)).toEqual([{ id: "a", left: 220, top: 100 }]);
    expect(placeEdgePills([face], [face], [{ id: "dot", x: 250, y: 110 }], bounds)).toEqual([{ id: "a", left: 84, top: 100 }]);
  });
});
