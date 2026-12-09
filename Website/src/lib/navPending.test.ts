import { describe, expect, it } from "vitest";
import { navigationTarget, pagePlace } from "./navPending";

const plain = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
const here = new URL("https://pickpilot.test/nba/studio?date=2026-11-13");
const link = (href: string, extra: Partial<{ target: string; download: boolean }> = {}) => ({ href, target: "", download: false, ...extra });

describe("navigationTarget", () => {
  it("is the next page's path and query for a plain click", () => {
    expect(navigationTarget(plain, link("https://pickpilot.test/nba/studio/leaders?window=season#top"), here)).toBe("/nba/studio/leaders?window=season");
  });

  it("reads a relative href against the page", () => {
    expect(navigationTarget(plain, link("/nba/studio/players"), here)).toBe("/nba/studio/players");
  });

  it("is null for the same page, even with a hash", () => {
    expect(navigationTarget(plain, link("https://pickpilot.test/nba/studio?date=2026-11-13#odds"), here)).toBeNull();
  });

  it("counts a change of query as another page", () => {
    expect(navigationTarget(plain, link("/nba/studio"), here)).toBe("/nba/studio");
  });

  it("is null for a new tab, a download or another site", () => {
    expect(navigationTarget({ ...plain, metaKey: true }, link("/nba/studio/players"), here)).toBeNull();
    expect(navigationTarget({ ...plain, button: 1 }, link("/nba/studio/players"), here)).toBeNull();
    expect(navigationTarget(plain, link("/nba/studio/players", { target: "_blank" }), here)).toBeNull();
    expect(navigationTarget(plain, link("/nba/studio/players", { download: true }), here)).toBeNull();
    expect(navigationTarget(plain, link("https://example.com/nba/studio/players"), here)).toBeNull();
  });

  it("allows an explicit _self target", () => {
    expect(navigationTarget(plain, link("/nba/studio/players", { target: "_self" }), here)).toBe("/nba/studio/players");
  });
});

describe("pagePlace", () => {
  it("drops the hash", () => {
    expect(pagePlace(new URL("https://pickpilot.test/a?b=1#c"))).toBe("/a?b=1");
  });
});
