import { describe, expect, it } from "vitest";
import type { PlayerGameLogEntry, PlayerProp } from "@/data/types";
import { compareProps, orderProps } from "./studioPlayer";

const game = (pts: number) => ({ pts, reb: 2, ast: 3, threes: 1 }) as PlayerGameLogEntry;
const prop = (stat: PlayerProp["stat"], grade: PlayerProp["grade"], line: number) => ({ stat, grade, line }) as PlayerProp;

describe("studio player props", () => {
  it("sorts a player's props by grade, then hit rate", () => {
    expect(compareProps("A", 0.5, "A-", 0.9)).toBeLessThan(0);
    expect(compareProps("A", 0.8, "A", 0.5)).toBeLessThan(0);
  });

  it("orders the posted props by grade, then by how often the log beat the line", () => {
    const log = [game(10), game(20), game(30)];
    const ordered = orderProps([prop("REB", "B", 1.5), prop("PTS", "A", 25.5), prop("AST", "A", 2.5)], log);
    expect(ordered.map((item) => item.stat)).toEqual(["AST", "PTS", "REB"]);
  });
});
