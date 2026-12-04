import { describe, expect, it } from "vitest";
import { boxesOverlap, COURT_ASPECT, COURT_SPOTS, COURT_TOKEN_SIZES, courtTokenBoxes, courtTokenSize, type CourtBox } from "./courtSpots";

/** The narrowest court a phone draws. */
const PHONE_COURT = 280;
/** The court at 1280px with the side panel open: an 872px page less the stage's padding. */
const PANEL_OPEN_COURT = 848;

function overlaps(boxes: readonly CourtBox[]): string[] {
  const found: string[] = [];
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => {
      if (boxesOverlap(a, b)) found.push(`${a.side} ${a.index} / ${b.side} ${b.index}`);
    }),
  );
  return found;
}

function outside(boxes: readonly CourtBox[], width: number): string[] {
  const height = width * COURT_ASPECT;
  return boxes.filter((box) => box.left < 0 || box.top < 0 || box.right > width || box.bottom > height).map((box) => `${box.side} ${box.index}`);
}

describe("courtTokenSize", () => {
  it("grows the tokens as the court widens", () => {
    expect(courtTokenSize(PHONE_COURT).id).toBe("compact");
    expect(courtTokenSize(500).id).toBe("medium");
    expect(courtTokenSize(PANEL_OPEN_COURT).id).toBe("full");
  });
});

describe("courtTokenBoxes", () => {
  it("mirrors the away half onto the home half", () => {
    COURT_SPOTS.away.forEach((spot, index) => {
      expect(COURT_SPOTS.home[index]).toEqual({ x: 1 - spot.x, y: spot.y });
    });
  });

  // The spots scale with the court and the tokens do not, so a size that fits at its narrowest fits everywhere above it.
  it.each(COURT_TOKEN_SIZES.map((size) => [size.id, size] as const))("keeps %s tokens apart and on the court at their narrowest", (_, size) => {
    const width = Math.max(size.minWidth, PHONE_COURT);
    const boxes = courtTokenBoxes(width, size);
    expect(overlaps(boxes)).toEqual([]);
    expect(outside(boxes, width)).toEqual([]);
  });

  it("keeps every name clear at 1280px with the panel open", () => {
    const boxes = courtTokenBoxes(PANEL_OPEN_COURT);
    expect(overlaps(boxes)).toEqual([]);
    expect(outside(boxes, PANEL_OPEN_COURT)).toEqual([]);
  });
});
