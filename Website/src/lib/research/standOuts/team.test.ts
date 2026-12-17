import { describe, expect, it } from "vitest";
import { clubNights, type ScheduleNight } from "@/lib/research/team/teamLog";
import { teamStandOuts } from "./team";

function finals(scores: readonly number[]): ScheduleNight[] {
  return scores.map((score, index) => ({
    id: `g${index}`,
    date: `2026-12-${String(index + 1).padStart(2, "0")}`,
    startsAt: `2026-12-${String(index + 1).padStart(2, "0")}T00:00:00Z`,
    status: "final",
    awayId: "bos",
    homeId: index % 2 === 0 ? "nyk" : "atl",
    awayScore: score,
    homeScore: 100,
    spreadAway: -4.5,
    spreadHome: 4.5,
    total: 210,
    moneylineAway: -150,
    moneylineHome: 130,
  }));
}

describe("teamStandOuts", () => {
  it("calls a clear win rate and a long streak, and skips a short head to head", () => {
    const nights = clubNights("bos", finals([120, 118, 115, 112, 111, 90]), []);
    const found = teamStandOuts(nights, "season", "win", "nyk", "NYK");
    expect(found.find((item) => item.id === "rate-win-season")).toMatchObject({
      tone: "good",
      figure: "83%",
      text: "Won 5 of 6 this season",
      targets: ["chart"],
    });
    expect(found.find((item) => item.id === "streak")).toBeUndefined();
    expect(teamStandOuts(nights, "h2h", "win", "nyk", "NYK")).toEqual([]);
  });

  it("names a cover and leaves a flat rate unsaid", () => {
    const nights = clubNights("bos", finals([110, 110, 110, 90, 90, 90]), []);
    expect(teamStandOuts(nights, "season", "spread", null, null).map((item) => item.id)).toEqual([]);
    const covers = clubNights("bos", finals([120, 120, 120, 120, 120, 120]), []);
    expect(teamStandOuts(covers, "l5", "spread", null, null)[0]).toMatchObject({
      text: "Covered in 5 of 5 last 5",
      targets: ["chart"],
    });
  });
});
