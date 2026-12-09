import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import { themeColorTokens } from "@/lib/themeTokens";

/** WCAG AA for body text. */
const AA = 4.5;

describe("studio theme", () => {
  const tokens = themeColorTokens(".theme-studio");

  it.each(["fg", "fg-soft", "fg-muted", "fg-subtle"])("%s text is readable on every surface it sits on", (text) => {
    for (const surface of ["canvas", "panel", "card", "raised"]) {
      expect(contrastRatio(tokens[text], tokens[surface]), `${text} on ${surface}`).toBeGreaterThanOrEqual(AA);
    }
  });

  it("selected text is readable on the selected fill", () => {
    expect(contrastRatio(tokens["selected-fg"], tokens.selected)).toBeGreaterThanOrEqual(AA);
  });

  it("menu check mark stands out on the chosen row", () => {
    expect(contrastRatio(tokens["menu-check"], tokens.active)).toBeGreaterThanOrEqual(3);
  });

  it.each(["accent-fg", "saved-fg", "action-fg"])("%s text is readable on cards", (text) => {
    expect(contrastRatio(tokens[text], tokens.card)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(tokens[text], tokens.raised)).toBeGreaterThanOrEqual(AA);
  });
});

describe.each([".studio-original", ".studio-harbor"])("%s", (selector) => {
  const tokens = themeColorTokens(selector);

  it.each(["fg", "fg-soft", "fg-muted", "fg-subtle", "accent-fg", "saved-fg", "action-fg", "good-fg", "bad-fg", "warn-fg"])(
    "%s text stays readable on the dark surfaces",
    (name) => {
      for (const fill of ["canvas", "inset", "panel", "card", "raised", "active"]) {
        expect(contrastRatio(tokens[name], tokens[fill]), `${name} on ${fill}`).toBeGreaterThanOrEqual(AA);
      }
    },
  );

  it.each([
    ["selected-fg", "selected"],
    ["accent-fg", "accent-soft"],
    ["saved-fg", "saved"],
  ])("%s is readable on %s", (text, fill) => {
    expect(contrastRatio(tokens[text], tokens[fill])).toBeGreaterThanOrEqual(AA);
  });

  it("menu check mark stands out on the chosen row", () => {
    expect(contrastRatio(tokens["menu-check"], tokens.active)).toBeGreaterThanOrEqual(3);
  });
});
