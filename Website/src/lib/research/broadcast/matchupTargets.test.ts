import { describe, expect, it } from "vitest";
import { getGameMatchup, getSlate } from "@/data/repository";
import { standOutTargets } from "../standOuts/targets";
import { matchupSectionForTarget } from "./matchupTargets";

describe("matchupSectionForTarget", async () => {
  const [game] = await getSlate("nba");
  const matchup = await getGameMatchup("nba", game!.id);
  const { rosters } = matchup!;

  it("opens Odds for a price and Injuries for an injury", () => {
    expect(matchupSectionForTarget(standOutTargets.offer("nyk-bos:spread:home"), rosters)).toEqual({ section: "odds" });
    expect(matchupSectionForTarget(standOutTargets.injury("someone"), rosters)).toEqual({ section: "injuries" });
  });

  it("opens Lineups for a starter, and the full rotation for a bench player", () => {
    const starter = rosters.home.starters[0]!;
    const bench = rosters.away.bench[0]!;
    expect(matchupSectionForTarget(standOutTargets.player(starter.player.id), rosters)).toEqual({ section: "lineups" });
    expect(matchupSectionForTarget(standOutTargets.player(bench.player.id), rosters)).toEqual({ section: "lineups", rotation: "full" });
  });

  it("leaves the section alone for a team, which every section shows, and for a player not in the game", () => {
    expect(matchupSectionForTarget(standOutTargets.team(rosters.home.team.id), rosters)).toBeNull();
    expect(matchupSectionForTarget(standOutTargets.player("nobody"), rosters)).toBeNull();
  });
});
