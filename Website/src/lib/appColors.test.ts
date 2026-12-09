import { describe, expect, it } from "vitest";
import { themeColorTokens } from "@/lib/themeTokens";
import { STUDIO_CHROME, STUDIO_FIELD } from "./appColors";

describe("app colours", () => {
  const original = themeColorTokens(".studio-original");

  it("match Original's top bar and page in globals.css", () => {
    expect(STUDIO_CHROME.toLowerCase()).toBe(original.panel.toLowerCase());
    expect(STUDIO_FIELD.toLowerCase()).toBe(original.canvas.toLowerCase());
  });
});
