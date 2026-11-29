import { describe, expect, it } from "vitest";
import { isPreviewGamesPath, previewStyle } from "./preview";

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
