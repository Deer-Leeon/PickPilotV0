import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { GameRoster, RotationPlayer } from "@/data/types";
import { CourtDuelList } from "./CourtDuelList";

function starter(id: string, name: string, grade: string | null): RotationPlayer {
  return { player: { id, name, headshotKey: null }, featuredProp: grade ? { grade } : null } as unknown as RotationPlayer;
}

function roster(abbr: string, starters: RotationPlayer[]): GameRoster {
  return { team: { abbr }, starters, bench: [], injuries: [] } as unknown as GameRoster;
}

const away = roster("NYK", [
  starter("brunson", "Jalen Brunson", "A"),
  starter("bridges", "Mikal Bridges", "A-"),
  starter("hart", "Josh Hart", null),
  starter("anunoby", "OG Anunoby", "C"),
  starter("towns", "Karl-Anthony Towns", "A"),
]);
const home = roster("BOS", [starter("white", "Derrick White", "B"), starter("brown", "Jaylen Brown", "B")]);

function render(selected: Parameters<typeof CourtDuelList>[0]["selected"] = null) {
  return renderToStaticMarkup(createElement(CourtDuelList, { away, home, selected, duelId: (index) => `duel-${index}` }));
}

describe("CourtDuelList", () => {
  it("has one row per position, PG to C", () => {
    const html = render();
    const positions = [...html.matchAll(/<label[^>]*>.*?<span[^>]*>(PG|SG|SF|PF|C)<\/span>/g)].map((match) => match[1]);
    expect(positions).toEqual(["PG", "SG", "SF", "PF", "C"]);
  });

  it("shows a grade only for a starter who has one", () => {
    const html = render();
    expect(html).toContain("Hart");
    const hartRow = html.split("<label").find((row) => row.includes("Hart")) ?? "";
    expect(hartRow).not.toMatch(/>[A-F][+-]?<\/span>/);
    expect(html).toContain(">A-</span>");
  });

  it("says a position has no starter instead of leaving it blank", () => {
    expect(render().match(/No starter/g)).toHaveLength(3);
  });

  it("marks the open duel as pressed", () => {
    const html = render({ type: "starter", index: 1 });
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    const pressed = html.split("<label").find((row) => row.includes('aria-pressed="true"')) ?? "";
    expect(pressed).toContain("Bridges");
  });
});
