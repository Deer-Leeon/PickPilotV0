import { describe, expect, it } from "vitest";
import { colorDistance, contrastRatio } from "@/lib/color";
import { themeColorTokens } from "@/lib/themeTokens";
import { matchupAccents, NEUTRAL_ACCENT, pairAccents, STUDIO_CARD, teamAccent } from "./teamAccent";

describe("teamAccent", () => {
  it("lifts against the same card shade the Studio theme uses", () => {
    expect(STUDIO_CARD.toLowerCase()).toBe(themeColorTokens(".theme-studio").card.toLowerCase());
  });

  it("keeps a team's stored colour when it already stands out", () => {
    expect(teamAccent({ color: "#F58426" })).toBe("#F58426");
  });

  it("lifts a near-black team colour until it reads on a card", () => {
    expect(contrastRatio(teamAccent({ color: "#00471B" }), STUDIO_CARD)).toBeGreaterThanOrEqual(3);
  });
});

describe("pairAccents", () => {
  it("keeps both clubs' colours when they are apart", () => {
    expect(pairAccents({ color: "#F58426" }, { color: "#007A33" }, "away")).toEqual({
      away: "#F58426",
      home: teamAccent({ color: "#007A33" }),
    });
  });

  it("greys the other club when the two colours are alike", () => {
    expect(pairAccents({ color: "#1D428A" }, { color: "#1D4289" }, "away").home).toBe(NEUTRAL_ACCENT);
    expect(pairAccents({ color: "#1D428A" }, { color: "#1D4289" }, "home").away).toBe(NEUTRAL_ACCENT);
  });
});

describe("matchupAccents", () => {
  it("keeps the away club and greys the home club when the two reds are alike", () => {
    const colors = matchupAccents({ color: "#CE1141" }, { color: "#E31837" });
    expect(colors.away).toBe(teamAccent({ color: "#CE1141" }));
    expect(colors.home).toBe(NEUTRAL_ACCENT);
  });

  it("keeps both clubs when the colours are apart", () => {
    expect(matchupAccents({ color: "#F58426" }, { color: "#007A33" })).toEqual({
      away: "#F58426",
      home: teamAccent({ color: "#007A33" }),
    });
  });
});

describe("colorDistance", () => {
  it("tells a red from a green of the same brightness", () => {
    expect(colorDistance("#FF0000", "#FF0000")).toBe(0);
    expect(colorDistance("#CE1141", "#007A33")).toBeGreaterThan(150);
  });
});
