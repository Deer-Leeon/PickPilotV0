import { describe, expect, it } from "vitest";
import { isPreviewGamesPath, previewStyle, styleSwitchHref } from "./preview";

describe("isPreviewGamesPath", () => {
  it("leaves the three games pages open", () => {
    expect(isPreviewGamesPath("/nba/games")).toBe(true);
    expect(isPreviewGamesPath("/nba/broadcast")).toBe(true);
    expect(isPreviewGamesPath("/nba/studio")).toBe(true);
    expect(isPreviewGamesPath("/nba/studio/")).toBe(true);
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
    expect(previewStyle("/nba/studio/players")).toBe("studio");
  });
});

describe("styleSwitchHref", () => {
  it("keeps the night on Games, and the chosen game where that style shows one", () => {
    expect(styleSwitchHref("broadcast", "/nba/games", "date=2026-11-14")).toBe("/nba/broadcast?date=2026-11-14");
    expect(styleSwitchHref("studio", "/nba/broadcast", "game=nyk-bos&date=2026-11-14")).toBe("/nba/studio?date=2026-11-14&game=nyk-bos");
    expect(styleSwitchHref("classic", "/nba/studio", "date=2026-11-14&game=nyk-bos")).toBe("/nba/games?date=2026-11-14");
  });

  it("opens Games for the full map, and stays on the map in Broadcast", () => {
    expect(styleSwitchHref("classic", "/nba/broadcast", "view=map&game=nyk-bos")).toBe("/nba/games");
    expect(styleSwitchHref("broadcast", "/nba/broadcast", "view=map&game=nyk-bos")).toBe("/nba/broadcast?game=nyk-bos&view=map");
    expect(styleSwitchHref("broadcast", "/nba/broadcast", "view=map&game=nyk-bos&palette=relay")).toBe(
      "/nba/broadcast?game=nyk-bos&view=map&palette=relay",
    );
    expect(styleSwitchHref("broadcast", "/nba/broadcast/matchup", "game=lal-mem&palette=booth")).toBe(
      "/nba/broadcast/matchup?game=lal-mem&palette=booth",
    );
  });

  it("keeps the matchup, its section and the full rotation", () => {
    expect(styleSwitchHref("broadcast", "/nba/games/nyk-bos/lineups", "rotation=full")).toBe("/nba/broadcast/matchup?game=nyk-bos&rotation=full");
    expect(styleSwitchHref("studio", "/nba/games/nyk-bos/injuries")).toBe("/nba/studio/matchup?game=nyk-bos&section=injuries");
    expect(styleSwitchHref("classic", "/nba/broadcast/matchup", "game=lal-mem&date=2026-11-14")).toBe("/nba/games/lal-mem/lineups");
    expect(styleSwitchHref("broadcast", "/nba/studio/matchup", "game=lal-mem&section=odds")).toBe("/nba/broadcast/matchup?game=lal-mem&section=odds");
    expect(styleSwitchHref("studio", "/nba/studio/matchup", "game=lal-mem&section=lineups&palette=signal")).toBe(
      "/nba/studio/matchup?game=lal-mem&section=lineups&palette=signal",
    );
  });

  it("keeps the player and the stat", () => {
    expect(styleSwitchHref("broadcast", "/nba/players/josh-hart", "stat=REB")).toBe("/nba/broadcast/players?player=josh-hart&stat=REB");
    expect(styleSwitchHref("classic", "/nba/studio/players", "player=josh-hart&date=2026-11-14&stat=REB")).toBe("/nba/players/josh-hart?stat=REB");
    expect(styleSwitchHref("studio", "/nba/broadcast/players", "date=2026-11-14&game=nyk-bos")).toBe("/nba/studio/players?game=nyk-bos&date=2026-11-14");
  });

  it("keeps Leaders, and the chart only on Broadcast", () => {
    expect(styleSwitchHref("studio", "/nba/leaders")).toBe("/nba/studio/leaders");
    expect(styleSwitchHref("classic", "/nba/broadcast/leaders", "date=2026-11-14&view=chart&game=nyk-bos")).toBe("/nba/leaders");
    expect(styleSwitchHref("broadcast", "/nba/studio/leaders", "date=2026-11-14")).toBe("/nba/broadcast/leaders?date=2026-11-14");
    expect(styleSwitchHref("broadcast", "/nba/broadcast/leaders", "view=chart")).toBe("/nba/broadcast/leaders?view=chart");
  });

  it("opens Games for a page the other styles do not share", () => {
    expect(styleSwitchHref("studio", "/nba/not-a-page")).toBe("/nba/studio");
  });
});
