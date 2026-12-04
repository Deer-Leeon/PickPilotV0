import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import { themeColorTokens } from "@/lib/themeTokens";
import { STUDIO_CARD, teamAccent } from "./teamAccent";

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
