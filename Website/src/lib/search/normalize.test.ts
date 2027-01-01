import { describe, expect, it } from "vitest";
import { coreWords, emphasize, fold, nameWords, spansOf } from "./normalize";

const texts = (name: string) => nameWords(name).map((word) => word.text);

describe("normalize", () => {
  it("drops accents and punctuation", () => {
    expect(fold("Luka Dončić")).toBe("luka doncic");
  });

  it("joins across apostrophes and full stops, and keeps both forms of a hyphen", () => {
    expect(texts("A.J. Green")).toEqual(["aj", "green"]);
    expect(texts("De'Aaron Fox")).toEqual(["deaaron", "fox"]);
    expect(texts("Shai Gilgeous-Alexander")).toEqual(["shai", "gilgeous", "alexander", "gilgeousalexander"]);
  });

  it("leaves a suffix out of the core name", () => {
    expect(coreWords("Jaren Jackson Jr.")).toEqual(["jaren", "jackson"]);
    expect(coreWords("Ernest Udeh, Jr.")).toEqual(["ernest", "udeh"]);
  });

  it("maps matched letters back onto the written name", () => {
    const [first] = nameWords("De'Aaron Fox");
    expect(emphasize("De'Aaron Fox", spansOf(first!, 0, 4))).toEqual([
      { text: "De'Aa", hit: true },
      { text: "ron Fox", hit: false },
    ]);
    expect(emphasize("Bam", [])).toEqual([{ text: "Bam", hit: false }]);
  });
});
