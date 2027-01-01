import { describe, expect, it } from "vitest";
import { logTable, yesNoCount } from "./logColumns";

const labels = (stat: Parameters<typeof logTable>[0]) => logTable(stat).columns.map((column) => column.label);

describe("log columns", () => {
  it("shows the counts behind the stat", () => {
    expect(labels("PTS")).toEqual(["PTS", "REB", "AST", "3PM"]);
    expect(logTable("PRA").total).toBe("Total");
    expect(labels("STL")).toEqual(["STL"]);
    expect(logTable("STL").total).toBeNull();
    expect(labels("SB")).toEqual(["STL", "BLK"]);
    expect(logTable("SB").total).toBe("Total");
    expect(labels("FSPP")).toEqual(["PTS", "REB", "AST", "STL", "BLK", "TOV"]);
    expect(logTable("FSPP").total).toBe("PP FS");
    expect(labels("DD")).toHaveLength(5);
  });

  it("counts hits over the newest games", () => {
    const game = (reb: number) => ({ pts: 20, reb, ast: 0, threes: 0, stl: 0, blk: 0 });
    expect(yesNoCount([game(12), game(1), game(11)], "DD")).toBe("In 2 of 3");
    expect(yesNoCount([game(12), game(1), game(11)], "DD", 2)).toBe("In 1 of 2");
    expect(yesNoCount([], "DD")).toBeNull();
  });
});
