import { describe, expect, it } from "vitest";
import { previewStyle, styleSwitchHref } from "./preview";

describe("previewStyle", () => {
  it("names the style from the path", () => {
    expect(previewStyle("/nba/studio/map")).toBe("broadcast");
    expect(previewStyle("/nba/studio")).toBe("studio");
    expect(previewStyle("/nba/studio/players")).toBe("studio");
  });
});

describe("styleSwitchHref", () => {
  it("keeps the night and the chosen game between Games and the map", () => {
    expect(styleSwitchHref("broadcast", "/nba/studio", "date=2026-11-14&game=nyk-bos")).toBe("/nba/studio/map?date=2026-11-14&game=nyk-bos");
    expect(styleSwitchHref("studio", "/nba/studio/map", "game=nyk-bos&date=2026-11-14&palette=harbor")).toBe(
      "/nba/studio?date=2026-11-14&game=nyk-bos&palette=harbor",
    );
    expect(styleSwitchHref("broadcast", "/nba/studio/map", "game=nyk-bos&date=2026-11-14&palette=harbor")).toBe(
      "/nba/studio/map?date=2026-11-14&game=nyk-bos&palette=harbor",
    );
  });

  it("opens the full map for Broadcast from every Studio page", () => {
    expect(styleSwitchHref("broadcast", "/nba/studio/matchup", "game=nyk-bos&date=2026-11-14")).toBe("/nba/studio/map?date=2026-11-14&game=nyk-bos");
    expect(styleSwitchHref("broadcast", "/nba/studio/matchup", "game=lal-mem&section=odds&palette=harbor")).toBe("/nba/studio/map?game=lal-mem&palette=harbor");
    expect(styleSwitchHref("broadcast", "/nba/studio/leaders", "date=2026-11-14&game=nyk-bos")).toBe("/nba/studio/map?date=2026-11-14&game=nyk-bos");
  });

  it("keeps the matchup, its section and the full rotation on Studio", () => {
    expect(styleSwitchHref("studio", "/nba/studio/matchup", "game=lal-mem&section=lineups&rotation=full&palette=harbor")).toBe(
      "/nba/studio/matchup?game=lal-mem&rotation=full&section=lineups&palette=harbor",
    );
    expect(styleSwitchHref("studio", "/nba/studio/matchup", "date=2026-11-14")).toBe("/nba/studio?date=2026-11-14");
  });

  it("keeps the player, the stat and Leaders on Studio", () => {
    expect(styleSwitchHref("studio", "/nba/studio/players", "player=josh-hart&date=2026-11-14&stat=REB")).toBe(
      "/nba/studio/players?player=josh-hart&date=2026-11-14&stat=REB",
    );
    expect(styleSwitchHref("studio", "/nba/studio/leaders", "date=2026-11-14")).toBe("/nba/studio/leaders?date=2026-11-14");
    expect(styleSwitchHref("studio", "/nba/studio/team", "team=bkn&date=2026-11-14&market=spread&window=l10&ranks=l3&palette=harbor")).toBe(
      "/nba/studio/team?team=bkn&date=2026-11-14&market=spread&window=l10&ranks=l3&palette=harbor",
    );
  });

  it("drops a palette Studio does not have, and opens Games for an unknown page", () => {
    expect(styleSwitchHref("broadcast", "/nba/studio", "game=nyk-bos&palette=relay")).toBe("/nba/studio/map?game=nyk-bos");
    expect(styleSwitchHref("broadcast", "/nba/studio", "season=2025&date=2026-06-13")).toBe("/nba/studio/map?date=2026-06-13");
    expect(styleSwitchHref("studio", "/nba/not-a-page")).toBe("/nba/studio");
    expect(styleSwitchHref("broadcast", "/nba/not-a-page")).toBe("/nba/studio/map");
  });
});
