import { describe, expect, it } from "vitest";
import type { DatedGame } from "@/lib/search/destination";
import { clubNights, type ScheduleNight } from "@/lib/research/team/teamLog";
import { linkedNight } from "./linkedNight";

function game(date: string, status: ScheduleNight["status"], awayScore: number | null, homeScore: number | null): ScheduleNight {
  return {
    id: "sas-bos",
    date,
    startsAt: `${date}T00:00:00Z`,
    status,
    awayId: "sas",
    homeId: "bos",
    awayScore,
    homeScore,
    spreadAway: 4.5,
    spreadHome: -4.5,
    total: 220,
    moneylineAway: -110,
    moneylineHome: -110,
  };
}

describe("linkedNight", () => {
  it("keeps the date when two seasons share a game id", () => {
    const dated: DatedGame[] = [{ id: "sas-bos", date: "2026-12-11", startsAt: "2026-12-11T00:00:00Z", awayId: "sas", homeId: "bos" }];
    const nights = clubNights("bos", [game("2026-01-10", "final", 100, 95), game("2026-12-11", "scheduled", null, null)], []);
    expect(linkedNight("bos", nights, dated, "2026-12-10")).toMatchObject({ date: "2026-12-11", status: "scheduled" });
  });
});
