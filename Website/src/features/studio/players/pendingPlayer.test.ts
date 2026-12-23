import { describe, expect, it } from "vitest";
import { pendingPlayer, urlNightDate } from "./pendingPlayer";

const performer = { id: "airious-bailey", name: "Airious Bailey", position: "G", headshotKey: "bailey" };
const catalog = { id: "airious-bailey", name: "A. Bailey", position: "SG", headshotKey: "catalog" };
const other = { id: "victor-wembanyama", name: "Victor Wembanyama", position: "C", headshotKey: "wemby" };

describe("pendingPlayer", () => {
  it("takes the performer row when that is who was tapped", () => {
    expect(pendingPlayer("airious-bailey", [performer], [catalog])).toEqual({
      id: "airious-bailey",
      name: "Airious Bailey",
      position: "G",
      headshotKey: "bailey",
    });
  });

  it("takes the search catalog when the performer list does not have him", () => {
    expect(pendingPlayer("airious-bailey", [other], [catalog])).toEqual({
      id: "airious-bailey",
      name: "A. Bailey",
      position: "SG",
      headshotKey: "catalog",
    });
  });

  it("returns no name when neither list has him, and never the player on screen", () => {
    expect(pendingPlayer("airious-bailey", [other], [other])).toBeNull();
  });
});

describe("urlNightDate", () => {
  it("treats a missing date as tonight", () => {
    expect(urlNightDate(null, "2026-12-25")).toBe("2026-12-25");
    expect(urlNightDate("2026-12-20", "2026-12-25")).toBe("2026-12-20");
  });
});
