import { describe, expect, it } from "vitest";
import { isPreviewGamesPath, previewStyle, styleSwitchHref } from "./preview";

describe("isPreviewGamesPath", () => {
  it("leaves the three games pages open", () => {
    expect(isPreviewGamesPath("/nba/games")).toBe(true);
    expect(isPreviewGamesPath("/nba/broadcast")).toBe(true);
    expect(isPreviewGamesPath("/nba/studio")).toBe(true);
    expect(isPreviewGamesPath("/nba/studio/")).toBe(true);
  });

  it("leaves the full map open", () => {
    expect(isPreviewGamesPath("/nba/studio/map")).toBe(true);
    expect(isPreviewGamesPath("/nba/studio/map/")).toBe(true);
  });

  it("locks every page past games", () => {
    expect(isPreviewGamesPath("/nba/games/nyk-bos/matchup")).toBe(false);
    expect(isPreviewGamesPath("/nba/broadcast/matchup")).toBe(false);
    expect(isPreviewGamesPath("/nba/broadcast/players")).toBe(false);
    expect(isPreviewGamesPath("/nba/broadcast/leaders")).toBe(false);
    expect(isPreviewGamesPath("/nba/studio/matchup")).toBe(false);
    expect(isPreviewGamesPath("/nba/studio/players")).toBe(false);
    expect(isPreviewGamesPath("/nba/studio/leaders")).toBe(false);
    expect(isPreviewGamesPath("/nba/players")).toBe(false);
    expect(isPreviewGamesPath("/nba/leaders")).toBe(false);
  });
});

describe("previewStyle", () => {
  it("names the design from the path", () => {
    expect(previewStyle("/nba/games")).toBe("classic");
    expect(previewStyle("/nba/players/josh-hart")).toBe("classic");
    expect(previewStyle("/nba/broadcast/leaders")).toBe("broadcast");
    expect(previewStyle("/nba/studio/map")).toBe("broadcast");
    expect(previewStyle("/nba/studio/players")).toBe("studio");
  });
});

describe("styleSwitchHref", () => {
  it("keeps the night on Games, and the chosen game where Studio shows one", () => {
    expect(styleSwitchHref("broadcast", "/nba/games", "date=2026-11-14")).toBe("/nba/studio/map?date=2026-11-14");
    expect(styleSwitchHref("studio", "/nba/broadcast", "game=nyk-bos&date=2026-11-14")).toBe("/nba/studio?date=2026-11-14&game=nyk-bos");
    expect(styleSwitchHref("classic", "/nba/studio", "date=2026-11-14&game=nyk-bos")).toBe("/nba/games?date=2026-11-14");
  });

  it("opens the full map for Broadcast, and Studio's Games from the map", () => {
    expect(styleSwitchHref("broadcast", "/nba/studio/matchup", "game=nyk-bos&date=2026-11-14")).toBe("/nba/studio/map?date=2026-11-14&game=nyk-bos");
    expect(styleSwitchHref("broadcast", "/nba/studio/map", "game=nyk-bos&date=2026-11-14&palette=harbor")).toBe(
      "/nba/studio/map?date=2026-11-14&game=nyk-bos&palette=harbor",
    );
    expect(styleSwitchHref("studio", "/nba/studio/map", "game=nyk-bos&date=2026-11-14&palette=harbor")).toBe(
      "/nba/studio?date=2026-11-14&game=nyk-bos&palette=harbor",
    );
    expect(styleSwitchHref("broadcast", "/nba/broadcast", "view=map&game=nyk-bos&palette=relay")).toBe("/nba/studio/map?game=nyk-bos");
    expect(styleSwitchHref("classic", "/nba/studio/map", "game=nyk-bos")).toBe("/nba/games");
  });

  it("keeps the matchup, its section and the full rotation on Studio", () => {
    expect(styleSwitchHref("broadcast", "/nba/games/nyk-bos/lineups", "rotation=full")).toBe("/nba/studio/map?game=nyk-bos");
    expect(styleSwitchHref("studio", "/nba/games/nyk-bos/injuries")).toBe("/nba/studio/matchup?game=nyk-bos&section=injuries");
    expect(styleSwitchHref("classic", "/nba/broadcast/matchup", "game=lal-mem&date=2026-11-14")).toBe("/nba/games/lal-mem/lineups");
    expect(styleSwitchHref("broadcast", "/nba/studio/matchup", "game=lal-mem&section=odds&palette=harbor")).toBe(
      "/nba/studio/map?game=lal-mem&palette=harbor",
    );
    expect(styleSwitchHref("studio", "/nba/studio/matchup", "game=lal-mem&section=lineups&palette=harbor")).toBe(
      "/nba/studio/matchup?game=lal-mem&section=lineups&palette=harbor",
    );
  });

  it("keeps the player and the stat on Studio, and opens the map for Broadcast", () => {
    expect(styleSwitchHref("broadcast", "/nba/players/josh-hart", "stat=REB")).toBe("/nba/studio/map");
    expect(styleSwitchHref("classic", "/nba/studio/players", "player=josh-hart&date=2026-11-14&stat=REB")).toBe("/nba/players/josh-hart?stat=REB");
    expect(styleSwitchHref("studio", "/nba/broadcast/players", "date=2026-11-14&game=nyk-bos")).toBe("/nba/studio/players?game=nyk-bos&date=2026-11-14");
  });

  it("keeps Leaders on Studio, and opens the map for Broadcast", () => {
    expect(styleSwitchHref("studio", "/nba/leaders")).toBe("/nba/studio/leaders");
    expect(styleSwitchHref("classic", "/nba/broadcast/leaders", "date=2026-11-14&view=chart&game=nyk-bos")).toBe("/nba/leaders");
    expect(styleSwitchHref("broadcast", "/nba/studio/leaders", "date=2026-11-14&game=nyk-bos")).toBe("/nba/studio/map?date=2026-11-14&game=nyk-bos");
  });

  it("opens Games for a page the other styles do not share", () => {
    expect(styleSwitchHref("studio", "/nba/not-a-page")).toBe("/nba/studio");
    expect(styleSwitchHref("broadcast", "/nba/not-a-page")).toBe("/nba/studio/map");
  });
});
