import { describe, expect, it } from "vitest";
import { allowedEdits, distance, soundKey } from "./fuzzy";
import { fitAll, fitter, playerKey, teamKey } from "./match";

const fit = (key: ReturnType<typeof playerKey>, query: string) => {
  const tokens = query.split(" ");
  return fitAll(key, tokens, tokens.map(fitter));
};

describe("fuzzy", () => {
  it("counts a swap as one edit and stops past the limit", () => {
    expect(distance("tautm", "tatum", 2)).toBe(1);
    expect(distance("abc", "xyz", 1)).toBe(2);
    expect(distance("wemba", "wembanyama", 1, true)).toBe(0);
  });

  it("allows more slips in longer words", () => {
    expect([3, 5, 8, 12].map(allowedEdits)).toEqual([0, 1, 2, 3]);
  });

  it("spells sound-alikes the same", () => {
    expect(soundKey("jokich")).toBe(soundKey("jokic"));
    expect(soundKey("donchich")).toBe(soundKey("doncic"));
  });
});

describe("fitAll", () => {
  it("finds misspelled names", () => {
    expect(fit(playerKey("Nikola Jokic"), "jokich")).not.toBeNull();
    expect(fit(playerKey("Luka Doncic"), "donchich")).not.toBeNull();
    expect(fit(playerKey("Victor Wembanyama"), "wembenyama")).not.toBeNull();
    expect(fit(playerKey("Giannis Antetokounmpo"), "antetokunmpo")).not.toBeNull();
  });

  it("ranks exact over prefix over a slip", () => {
    const key = playerKey("Jayson Tatum");
    expect(fit(key, "tatum")!.score).toBeGreaterThan(fit(key, "tat")!.score);
    expect(fit(key, "tat")!.score).toBeGreaterThan(fit(key, "tatun")!.score);
  });

  it("reads any order, joined names and nicknames", () => {
    expect(fit(playerKey("Jayson Tatum"), "tatum jay")).not.toBeNull();
    expect(fit(playerKey("Jayson Tatum"), "jaysontatum")).not.toBeNull();
    expect(fit(playerKey("Giannis Antetokounmpo"), "greek freak")).not.toBeNull();
    expect(fit(playerKey("Karl-Anthony Towns"), "kat")).not.toBeNull();
    expect(fit(playerKey("Chris Paul"), "cp3")).not.toBeNull();
  });

  it("knows club slang for NBA clubs only", () => {
    expect(fit(teamKey({ abbr: "GSW", city: "Golden State", nickname: "Warriors", fullName: "Golden State Warriors" }), "dubs")).not.toBeNull();
    expect(fit(teamKey({ abbr: "HAW", city: "Hawaii", nickname: "Warriors", fullName: "Hawaii Warriors" }), "dubs")).toBeNull();
  });
});
