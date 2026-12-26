import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import type { MockupCastPlayer } from "@/lib/research/studio/mockupCast";
import { MOCKUP_WAITING, MOCKUP_WIDGET_IDS, mockupIsDrawn } from "./catalog";
import { MockupDrawing } from "./drawn";

const noop = () => {};

const player = { id: "p1", name: "Test Player", teamAbbr: "BOS", teamName: "Boston Celtics", headshotKey: null, mates: [] } as unknown as MockupCastPlayer;

function props(id: ComponentProps<typeof MockupDrawing>["id"]): ComponentProps<typeof MockupDrawing> {
  return {
    id,
    player,
    seasonLabel: "2026-27",
    rest: undefined,
    line: undefined,
    lastFive: undefined,
    standings: undefined,
    odds: undefined,
    comparison: undefined,
    compareState: { view: "radar", attack: "away", window: "season", onView: noop, onAttack: noop, onWindow: noop },
    injuries: undefined,
    lineups: undefined,
    sample: "season",
    seasonShortLabel: "26-27",
    onSample: noop,
    live: undefined,
    bench: undefined,
    top25: undefined,
    splits: undefined,
    preview: null,
    liveState: { play: null, shots: "him", result: "all", boxOther: false, onPlay: noop, onShots: noop, onResult: noop, onBoxOther: noop },
    startingFive: undefined,
    fiveState: { other: false, onOther: noop },
    usage: undefined,
    league: "nba",
    night: undefined,
  };
}

function render(id: ComponentProps<typeof MockupDrawing>["id"]): string {
  return renderToStaticMarkup(createElement(NuqsTestingAdapter, null, createElement(MockupDrawing, props(id))));
}

describe("mockup drawings", () => {
  it("draws every tab that is not waiting for data, even with no saved rows", () => {
    for (const id of MOCKUP_WIDGET_IDS.filter(mockupIsDrawn)) {
      const html = render(id);
      expect(html, id).not.toBe("");
    }
  });

  it("has no drawing for a waiting tab", () => {
    for (const id of Object.keys(MOCKUP_WAITING) as (keyof typeof MOCKUP_WAITING)[]) {
      expect(render(id), id).toBe("");
    }
  });
});
