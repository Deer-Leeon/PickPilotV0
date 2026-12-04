import { describe, expect, it } from "vitest";
import type { Game } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { slateTipGroups } from "./tipGroups";

function game(id: string, startsAt: string, network: string): Game {
  return { id, startsAt, network } as Game;
}

describe("slateTipGroups", () => {
  it("groups by tip time and network, earliest first, keeping each group's order", () => {
    const early = "2026-11-14T00:00:00Z";
    const late = "2026-11-14T03:00:00Z";
    const groups = slateTipGroups([game("c", late, "NBA LP"), game("a", early, "TNT"), game("b", early, "ESPN"), game("d", early, "TNT")]);
    expect(groups.map((group) => [group.label, group.games.map((entry) => entry.id)])).toEqual([
      [`${formatTipTime(early)} · ESPN`, ["b"]],
      [`${formatTipTime(early)} · TNT`, ["a", "d"]],
      [`${formatTipTime(late)} · NBA LP`, ["c"]],
    ]);
  });

  it("has no groups for an empty night", () => {
    expect(slateTipGroups([])).toEqual([]);
  });
});
