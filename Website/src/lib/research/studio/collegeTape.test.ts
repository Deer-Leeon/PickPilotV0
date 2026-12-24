import { describe, expect, it } from "vitest";
import { enrichCbbPlay, isCbbFieldGoal, namesInPlayText } from "./collegeTape";

const play = {
  order: 1,
  type: "JumpShot",
  text: "Gerard O'Keefe makes 19-foot pullup jump shot (Mason Ritter assists)",
  homeScore: 2,
  awayScore: 0,
  period: 1,
  clock: "19:12",
  scoring: true,
  shooting: false,
  scoreValue: 2,
  pointsAttempted: null as number | null,
  team: "MEM",
  x: null,
  y: null,
  participants: [] as number[],
  names: [] as string[],
};

describe("college tape plays", () => {
  it("treats a JumpShot as a field goal and leaves a free throw alone", () => {
    expect(isCbbFieldGoal("JumpShot")).toBe(true);
    expect(isCbbFieldGoal("LayUpShot")).toBe(true);
    expect(isCbbFieldGoal("MadeFreeThrow")).toBe(false);
  });

  it("reads box names from the play text in written order", () => {
    expect(namesInPlayText(play.text, ["Mason Ritter", "Gerard O'Keefe", "O'Keefe"])).toEqual(["Gerard O'Keefe", "Mason Ritter"]);
  });

  it("fills a live play's shot flag and names from the type and the box", () => {
    expect(enrichCbbPlay(play, ["Gerard O'Keefe", "Mason Ritter"])).toMatchObject({
      shooting: true,
      pointsAttempted: 2,
      names: ["Gerard O'Keefe", "Mason Ritter"],
    });
  });

  it("keeps names and a shot flag the seed already saved", () => {
    expect(enrichCbbPlay({ ...play, shooting: true, names: ["Jamier Jones"], pointsAttempted: 2 }, ["Someone Else"])).toMatchObject({
      shooting: true,
      names: ["Jamier Jones"],
      pointsAttempted: 2,
    });
  });
});
