import { describe, expect, it } from "vitest";
import { playerHeadshotUrl, SHOW_LEAGUE_PICTURES, sportLogoUrl, teamLogoUrl } from "./imageUrls";

describe("imageUrls", () => {
  it("keeps league pictures off until written permission", () => {
    expect(SHOW_LEAGUE_PICTURES).toBe(false);
  });

  it("returns no team logo, headshot, or sport mark", () => {
    expect(teamLogoUrl("1610612747")).toBeNull();
    expect(teamLogoUrl("cbb:150")).toBeNull();
    expect(playerHeadshotUrl("2544")).toBeNull();
    expect(playerHeadshotUrl("2544", "stage")).toBeNull();
    expect(sportLogoUrl("nba")).toBeNull();
    expect(sportLogoUrl("wnba")).toBeNull();
    expect(sportLogoUrl("nfl")).toBeNull();
    expect(sportLogoUrl("nhl")).toBeNull();
    expect(sportLogoUrl("cbb")).toBeNull();
    expect(sportLogoUrl("soccer")).toBeNull();
    expect(sportLogoUrl("cfb")).toBeNull();
    expect(sportLogoUrl("mlb")).toBeNull();
  });
});
