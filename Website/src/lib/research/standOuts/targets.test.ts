import { describe, expect, it } from "vitest";
import { splitTarget, standOutTargets } from "./targets";

describe("stand-out targets", () => {
  it("reads which breakdown split a key points at", () => {
    expect(splitTarget(standOutTargets.split("zone", "rim"))).toEqual({ kind: "zone", id: "rim" });
    expect(splitTarget(standOutTargets.split("play", "pnrHandler"))).toEqual({ kind: "play", id: "pnrHandler" });
    expect(splitTarget(standOutTargets.player("jayson-tatum"))).toBeNull();
    expect(splitTarget("split:team:rim")).toBeNull();
  });
});
