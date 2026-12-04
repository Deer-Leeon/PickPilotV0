import { beforeAll, describe, expect, it } from "vitest";
import { getSlatePlayers } from "@/data/repository";
import type { Grade, RotationPlayer } from "@/data/types";
import { classicLinks } from "@/lib/routes";
import { formatPropLine } from "../stats";
import { featuredPropStandOuts } from "./props";
import { standOutTargets } from "./targets";

const links = classicLinks("nba");
let starter: RotationPlayer;

beforeAll(async () => {
  const nykBos = (await getSlatePlayers("nba")).find(({ game }) => game.id === "nyk-bos")!;
  starter = nykBos.rosters.home.starters.find((entry) => entry.featuredProp)!;
});

function withProp(hits: { hits: number; total: number } | null, grade: Grade = "B"): RotationPlayer {
  return { ...starter, featuredProp: { ...starter.featuredProp!, grade }, featuredHits: hits };
}

describe("featuredPropStandOuts", () => {
  it("names the market and the season sample behind the hit rate", () => {
    const prop = starter.featuredProp!;
    expect(featuredPropStandOuts([withProp({ hits: 8, total: 12 })], links)).toEqual([
      {
        id: `prop:${starter.player.id}:${prop.stat}`,
        tone: "good",
        subject: starter.player.name,
        figure: "67%",
        text: `Over ${formatPropLine(prop.line, prop.stat)} · 8 of 12 this season`,
        href: links.player(starter.player.id, prop.stat),
        targets: [standOutTargets.player(starter.player.id), standOutTargets.team(starter.player.teamId)],
      },
    ]);
  });

  it("adds the grade when it agrees, and lists the prop once", () => {
    const found = featuredPropStandOuts([withProp({ hits: 9, total: 12 }, "A")], links);
    expect(found).toHaveLength(1);
    expect(found[0]!.text).toMatch(/ · 9 of 12 this season · graded A$/);
  });

  it("falls back on a top or bottom grade when the hit rate says nothing, still naming the sample", () => {
    const found = featuredPropStandOuts([withProp({ hits: 6, total: 12 }, "A")], links);
    expect(found).toEqual([expect.objectContaining({ tone: "good", figure: "A" })]);
    expect(found[0]!.text).toMatch(/ · 6 of 12 this season$/);
  });

  it("puts the clearest hit rates first, then the best grades and the worst", () => {
    const players = [withProp({ hits: 7, total: 10 }), withProp({ hits: 1, total: 10 })].map((entry, index) => ({
      ...entry,
      player: { ...entry.player, id: `p${index}` },
    }));
    expect(featuredPropStandOuts(players, links).map((item) => [item.id.split(":")[1], item.tone])).toEqual([
      ["p1", "bad"],
      ["p0", "good"],
    ]);
  });

  it("skips players with no prop posted", () => {
    expect(featuredPropStandOuts([{ ...starter, featuredProp: null, featuredHits: null }], links)).toEqual([]);
  });

  it("calls nothing out on a small sample, and never calls missing games 0%", () => {
    expect(featuredPropStandOuts([withProp({ hits: 4, total: 4 })], links)).toEqual([]);
    expect(featuredPropStandOuts([withProp(null)], links)).toEqual([]);
    expect(featuredPropStandOuts([{ ...starter, featuredProp: null }], links)).toEqual([]);
  });
});
