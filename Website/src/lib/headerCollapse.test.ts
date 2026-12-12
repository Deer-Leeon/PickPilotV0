import { describe, expect, it } from "vitest";
import { initialHeaderState, nextHeaderState, resizedHeaderState, type HeaderState } from "./headerCollapse";

const ROW = 44;
const view = (top: number, height = 500, scrollHeight = 3000) => ({ top, height, scrollHeight });
const run = (tops: readonly number[], start: HeaderState = initialHeaderState(view(0))) =>
  tops.reduce((state, top) => nextHeaderState(state, view(top), { rowHeight: ROW }), start);

describe("nextHeaderState", () => {
  it("stays open near the top", () => {
    expect(run([10, 30, 44]).collapsed).toBe(false);
  });

  it("folds once the reader has scrolled down past the threshold", () => {
    const resting = initialHeaderState(view(100));
    expect(run([111], resting).collapsed).toBe(false);
    expect(run([112], resting).collapsed).toBe(true);
  });

  it("opens again after a scroll up past the threshold", () => {
    const folded = run([100, 400]);
    expect(folded.collapsed).toBe(true);
    expect(run([390], folded).collapsed).toBe(true);
    expect(run([388], folded).collapsed).toBe(false);
  });

  it("measures a scroll down from the highest point reached", () => {
    const resting = initialHeaderState(view(300));
    expect(run([250, 261], resting).collapsed).toBe(false);
    expect(run([250, 262], resting).collapsed).toBe(true);
  });

  it("measures a scroll up from the deepest point reached", () => {
    const folded = run([100, 400, 600]);
    expect(run([590], folded).collapsed).toBe(true);
    expect(run([588], folded).collapsed).toBe(false);
  });

  it("opens at the top even when folded", () => {
    expect(run([40], run([100, 400])).collapsed).toBe(false);
  });

  it("does not open on the bounce at the bottom", () => {
    const end = 3000 - 500;
    const pulled = run([100, end, end + 30]);
    expect(run([end], pulled).collapsed).toBe(true);
    expect(run([end - 20], run([100, end])).collapsed).toBe(false);
  });

  it("only moves the turn point when the scroll area changed height", () => {
    const folded = run([100, 400]);
    const resized = nextHeaderState(folded, view(356, 544), { rowHeight: ROW });
    expect(resized).toEqual({ collapsed: true, turn: 356, height: 544 });
  });

  it("keeps the same state when nothing changed", () => {
    const folded = run([100, 400]);
    expect(nextHeaderState(folded, view(400), { rowHeight: ROW })).toBe(folded);
  });
});

describe("initialHeaderState", () => {
  it("starts folded when the page opens already scrolled past the crumb row", () => {
    expect(initialHeaderState(view(0), ROW).collapsed).toBe(false);
    expect(initialHeaderState(view(ROW), ROW).collapsed).toBe(false);
    expect(initialHeaderState(view(ROW + 1), ROW).collapsed).toBe(true);
  });
});

describe("resizedHeaderState", () => {
  it("keeps the fold and starts the next run where the area is", () => {
    const folded = run([100, 400]);
    const resized = resizedHeaderState(folded, view(400, 544));
    expect(resized).toEqual({ collapsed: true, turn: 400, height: 544 });
    expect(nextHeaderState(resized, view(360, 544), { rowHeight: ROW }).collapsed).toBe(false);
  });
});
