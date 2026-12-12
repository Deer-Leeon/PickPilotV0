import { describe, expect, it } from "vitest";
import { headshotFor } from "./headshots";
import { matchHeadshots, normalizePlayerName, type IndexPerson, type SavedPerson } from "./headshotMatch";

const index = (nbaId: string, name: string, team: string | null = "BOS"): IndexPerson => ({ nbaId, name, team });
const saved = (vendorId: string, name: string, team: string | null = "BOS"): SavedPerson => ({ vendorId, name, team });

describe("normalizePlayerName", () => {
  it("folds spacing, periods, apostrophes, Jr and accents", () => {
    expect(normalizePlayerName("  Gary Trent Jr. ")).toBe("gary trent");
    expect(normalizePlayerName("D'Angelo Russell")).toBe("dangelo russell");
    expect(normalizePlayerName("Nikola Jokić")).toBe("nikola jokic");
    expect(normalizePlayerName("Jrue Holiday")).toBe("jrue holiday");
  });
});

describe("matchHeadshots", () => {
  it("stores the one saved player who matches one NBA person", () => {
    expect(matchHeadshots([saved("7", "Jayson Tatum")], [index("1628369", "Jayson Tatum")], {})).toEqual([
      { vendorId: "7", nbaId: "1628369" },
    ]);
  });

  it("keeps a checked id when the index has a different one", () => {
    expect(matchHeadshots([saved("7", "Jayson Tatum")], [index("1", "Jayson Tatum")], { "Jayson Tatum": "1628369" })).toEqual([
      { vendorId: "7", nbaId: "1628369" },
    ]);
  });

  it("uses a checked id when the index has no row", () => {
    expect(matchHeadshots([saved("7", "Jayson Tatum")], [], { "Jayson Tatum": "1628369" })).toEqual([{ vendorId: "7", nbaId: "1628369" }]);
  });

  it("leaves a shared NBA display name blank", () => {
    const people = [index("1", "Chris Smith", "BOS"), index("2", "Chris Smith", "NYK")];
    expect(matchHeadshots([saved("7", "Chris Smith")], people, {})).toEqual([]);
  });

  it("gives both saved ids the photo when their latest clubs match", () => {
    const people = [saved("1", "Dillon Jones", "OKC"), saved("2", "Dillon Jones", "OKC")];
    expect(matchHeadshots(people, [index("9", "Dillon Jones", "OKC")], {})).toEqual([
      { vendorId: "1", nbaId: "9" },
      { vendorId: "2", nbaId: "9" },
    ]);
  });

  it("gives both the photo when one club is the club on the index", () => {
    const people = [saved("1", "Dillon Jones", "OKC"), saved("2", "Dillon Jones", "WAS")];
    expect(matchHeadshots(people, [index("9", "Dillon Jones", "OKC")], {})).toEqual([
      { vendorId: "1", nbaId: "9" },
      { vendorId: "2", nbaId: "9" },
    ]);
  });

  it("leaves both blank when the clubs differ and neither is on the index", () => {
    const people = [saved("1", "Dillon Jones", "OKC"), saved("2", "Dillon Jones", "WAS")];
    expect(matchHeadshots(people, [index("9", "Dillon Jones", "BOS")], {})).toEqual([]);
  });

  it("leaves anyone the index and the checked list both miss", () => {
    expect(matchHeadshots([saved("7", "Airious Bailey")], [], {})).toEqual([]);
  });
});

describe("headshotFor", () => {
  it("reads the committed map, then the checked name", () => {
    expect(headshotFor(434, "Someone Else")).toBe("1628369");
    expect(headshotFor(0, "Jayson Tatum")).toBe("1628369");
    expect(headshotFor(0, "Airious Bailey")).toBeNull();
  });
});
