import { describe, expect, it } from "vitest";
import { buildCatalog, searchCatalog, type SearchPlayer, type SearchTeam } from "./catalog";

const spurs: SearchTeam = {
  id: "sas",
  abbr: "SAS",
  city: "San Antonio",
  nickname: "Spurs",
  fullName: "San Antonio Spurs",
  logoKey: "1",
  wins: 21,
  losses: 6,
};
const celtics: SearchTeam = {
  id: "bos",
  abbr: "BOS",
  city: "Boston",
  nickname: "Celtics",
  fullName: "Boston Celtics",
  logoKey: "2",
  wins: 0,
  losses: 0,
};
const sixers: SearchTeam = {
  id: "phi",
  abbr: "PHI",
  city: "Philadelphia",
  nickname: "76ers",
  fullName: "Philadelphia 76ers",
  logoKey: "3",
  wins: 10,
  losses: 15,
};

const tatum: SearchPlayer = { id: "jayson-tatum", name: "Jayson Tatum", teamId: "bos", position: "F", headshotKey: "1628369" };
const wembanyama: SearchPlayer = { id: "victor-wembanyama", name: "Victor Wembanyama", teamId: "sas", position: "C", headshotKey: null };
const gone: SearchPlayer = { id: "nobody", name: "Nobody", teamId: "missing", position: "G", headshotKey: null };

const catalog = buildCatalog([tatum, wembanyama, gone], [spurs, celtics, sixers]);

describe("searchCatalog", () => {
  it("opens a club from a short name, and leaves a player with no club out", () => {
    const hits = searchCatalog(catalog, "spur");
    expect(hits[0]).toMatchObject({ kind: "team", id: "sas", detail: "21-6" });
    expect(hits.some((hit) => hit.id === "nobody")).toBe(false);
    expect(searchCatalog(catalog, "sas")[0]).toMatchObject({ kind: "team", id: "sas" });
  });

  it("finds a player by his last name, his initials and a one-letter miss", () => {
    expect(searchCatalog(catalog, "tatum")[0]).toMatchObject({ kind: "player", id: "jayson-tatum", detail: "BOS · F" });
    expect(searchCatalog(catalog, "jt")[0]).toMatchObject({ id: "jayson-tatum" });
    expect(searchCatalog(catalog, "tatm")[0]).toMatchObject({ id: "jayson-tatum" });
  });

  it("puts the club ahead of his players when the match is as strong", () => {
    expect(searchCatalog(catalog, "bos").map((hit) => hit.kind)[0]).toBe("team");
    expect(searchCatalog(catalog, "bos").some((hit) => hit.id === "jayson-tatum")).toBe(true);
  });

  it("accepts a nickname the club's name does not contain", () => {
    expect(searchCatalog(catalog, "sixers")[0]).toMatchObject({ id: "phi" });
  });

  it("asks for every word, and says nothing for a blank or an unknown name", () => {
    expect(searchCatalog(catalog, "jayson spurs")).toEqual([]);
    expect(searchCatalog(catalog, "   ")).toEqual([]);
    expect(searchCatalog(catalog, "zzzz")).toEqual([]);
  });

  it("leaves a record off a club that has not played", () => {
    expect(searchCatalog(catalog, "celtics")[0]?.detail).toBe("");
  });
});
