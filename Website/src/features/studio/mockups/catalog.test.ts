import { describe, expect, it } from "vitest";
import { MOCKUP_GROUPS, MOCKUP_WAITING, MOCKUP_WIDGETS, MOCKUP_WIDGET_IDS, firstMockupWidget, mockupIsDrawn, mockupWidgetIn, widgetsIn } from "./catalog";

describe("mockup catalog", () => {
  it("lists every id once, and every group has a first tab", () => {
    expect(new Set(MOCKUP_WIDGET_IDS).size).toBe(MOCKUP_WIDGET_IDS.length);
    expect(MOCKUP_WIDGETS.every((widget) => (MOCKUP_WIDGET_IDS as readonly string[]).includes(widget.id))).toBe(true);
    for (const group of MOCKUP_GROUPS) {
      const ids = widgetsIn(group).map((widget) => widget.id);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("opens each group on its first widget", () => {
    expect(firstMockupWidget("pregame")).toBe("ai");
    expect(firstMockupWidget("live")).toBe("game");
    expect(firstMockupWidget("college")).toBe("share");
    expect(firstMockupWidget("more")).toBe("movement");
  });

  it("puts every id in some group, and has no Preview tab", () => {
    for (const id of MOCKUP_WIDGET_IDS) expect(MOCKUP_WIDGETS.some((widget) => widget.id === id), id).toBe(true);
    expect((MOCKUP_WIDGET_IDS as readonly string[]).includes("preview")).toBe(false);
  });

  it("lists More as Line movement, which waits for data", () => {
    expect(widgetsIn("more").map((widget) => widget.id)).toEqual(["movement"]);
    expect(Object.keys(MOCKUP_WAITING)).toEqual(["movement"]);
    expect(mockupIsDrawn("movement")).toBe(false);
    expect(mockupIsDrawn("ai")).toBe(true);
  });

  it("sends an old Preview link to More's first tab", () => {
    expect(mockupWidgetIn("more", "preview").id).toBe("movement");
  });

  it("opens Pregame on the AI preview and still ends with the team selector", () => {
    expect(widgetsIn("pregame").map((widget) => widget.id)).toEqual([
      "ai",
      "share",
      "health",
      "win",
      "last-five",
      "odds",
      "lineups",
      "comparison",
      "injuries",
      "teams",
    ]);
    expect(widgetsIn("pregame").at(-1)?.id).toBe("teams");
  });

  it("lists the twelve college tabs, including the four college drawings and the AI preview", () => {
    expect(widgetsIn("college").map((widget) => widget.id)).toEqual([
      "share",
      "health",
      "win",
      "last-five",
      "standings",
      "odds",
      "starting-five",
      "game",
      "bench",
      "top-25",
      "splits",
      "ai",
    ]);
  });
});
