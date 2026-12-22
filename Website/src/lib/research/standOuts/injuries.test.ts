import { describe, expect, it } from "vitest";
import type { InjuryReportEntry, InjuryStatus } from "@/data/types";
import { availabilityStandOut, impactStandOut } from "./injuries";

function entry(playerName: string, status: InjuryStatus, impactNote: string | null = null): InjuryReportEntry {
  return { id: `inj-${playerName}`, teamId: "bos", playerId: null, playerName, position: "G", status, injury: "Left Ankle Sprain", impactNote, headshotKey: null, minutes: null, points: null, averagesSeason: null, withoutHim: null };
}

describe("availabilityStandOut", () => {
  it("calls out and doubtful bad, with the status as the figure", () => {
    expect(availabilityStandOut(entry("D Out", "OUT"), "BOS", null)).toMatchObject({ tone: "bad", subject: "D Out", figure: "OUT", text: "BOS · Left Ankle Sprain" });
    expect(availabilityStandOut(entry("C Doubtful", "DOUBTFUL"), "BOS", null)).toMatchObject({ tone: "bad", figure: "DOUBT", text: "BOS · Left Ankle Sprain" });
  });

  it("names the reason, not the write-up that follows the report line", () => {
    const written = entry("Caleb Wilson", "OUT");
    written.injury = "Injury/Illness - Right Metacarpal Fracture (2026-12-10, CHI@ORL). Prior reporting: he will miss four to six weeks.";
    expect(availabilityStandOut(written, "CHI", null)?.text).toBe("CHI · Right Metacarpal Fracture");
  });

  it("calls probable good and spells it out, and leaves questionable out", () => {
    expect(availabilityStandOut(entry("A Probable", "PROBABLE"), "BOS", null)).toMatchObject({ tone: "good", figure: null, text: "Probable for BOS · Left Ankle Sprain" });
    expect(availabilityStandOut(entry("B Questionable", "QUESTIONABLE"), "BOS", null)).toBeNull();
  });

  it("points at the player's row on the report, then at their team, and keeps the link it is given", () => {
    const found = availabilityStandOut(entry("D Out", "OUT"), "BOS", "/nba/studio/matchup?game=nyk-bos&section=injuries");
    expect(found?.targets).toEqual(["injury:inj-D Out", "team:bos"]);
    expect(found?.href).toBe("/nba/studio/matchup?game=nyk-bos&section=injuries");
  });
});

describe("impactStandOut", () => {
  it("shows the feed's note on who gains as written, as good news with no figure", () => {
    expect(impactStandOut(entry("Mitchell Robinson", "OUT", "Karl-Anthony Towns +3.8 Reb/G boost"), null)).toMatchObject({
      id: "inj-Mitchell Robinson:impact",
      tone: "good",
      subject: "Without Robinson",
      figure: null,
      text: "Karl-Anthony Towns +3.8 Reb/G boost",
    });
  });

  it("only reads a note on a player who is out or doubtful", () => {
    expect(impactStandOut(entry("A Probable", "PROBABLE", "Someone gains"), null)).toBeNull();
    expect(impactStandOut(entry("D Out", "OUT"), null)).toBeNull();
  });
});
