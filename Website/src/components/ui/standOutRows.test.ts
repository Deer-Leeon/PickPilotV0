import { describe, expect, it } from "vitest";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { settleStandOutRows, type StandOutRowState } from "./standOutRows";

const finding = (id: string, text = id, tone: StandOut["tone"] = "good"): StandOut => ({
  id,
  tone,
  subject: id,
  figure: null,
  text,
  href: null,
  targets: [],
});

const rows = (items: StandOut[], motion: StandOutRowState["motion"] = "stay"): StandOutRowState[] => items.map((item) => ({ item, motion }));

const drawn = (settled: StandOutRowState[]) => settled.map((row) => `${row.item.id}:${row.motion}`);

describe("settleStandOutRows", () => {
  it("keeps the first arrival playing when the same findings come through again", () => {
    const previous = rows([finding("a"), finding("b")], "enter");
    const settled = settleStandOutRows(previous, [finding("a"), finding("b")]);
    expect(settled).toEqual(previous);
  });

  it("keeps a finding that is still there, and does not play it in again", () => {
    const kept = finding("hart", "last 5");
    const previous = rows([kept, finding("tatum")]);
    const next = [finding("hart", "last 10"), finding("tatum")];
    const settled = settleStandOutRows(previous, next);
    expect(drawn(settled)).toEqual(["hart:stay", "tatum:stay"]);
    expect(settled[0]?.item.text).toBe("last 10");
    expect(settled[1]).toBe(previous[1]);
  });

  it("closes up a finding the filter drops, in the spot it had", () => {
    const previous = rows([finding("a"), finding("b"), finding("c")]);
    expect(drawn(settleStandOutRows(previous, [finding("a"), finding("c")]))).toEqual(["a:stay", "b:leave", "c:stay"]);
  });

  it("closes up a finding in its own spot when another takes that place", () => {
    const previous = rows([finding("a"), finding("b"), finding("c")]);
    expect(drawn(settleStandOutRows(previous, [finding("a"), finding("b"), finding("d")]))).toEqual(["a:stay", "b:stay", "c:leave", "d:arrive"]);
  });

  it("fades in a finding the filter adds, where it belongs", () => {
    const previous = rows([finding("a"), finding("c")]);
    expect(drawn(settleStandOutRows(previous, [finding("d"), finding("a"), finding("c")]))).toEqual(["d:arrive", "a:stay", "c:stay"]);
  });

  it("leaves the rows that remain in their order", () => {
    const previous = rows([finding("a"), finding("b"), finding("c")]);
    expect(drawn(settleStandOutRows(previous, [finding("c"), finding("a"), finding("b")]))).toEqual(["a:stay", "b:stay", "c:stay"]);
  });

  it("lets a replaced list close up in place, with the new rows after it", () => {
    const previous = rows([finding("a"), finding("b")]);
    expect(drawn(settleStandOutRows(previous, [finding("c"), finding("d")]))).toEqual(["a:leave", "b:leave", "c:arrive", "d:arrive"]);
  });

  it("moves a finding that changes tone out of one group and into the other", () => {
    const previous = rows([finding("hart", "hot", "good"), finding("out", "out", "bad")]);
    const settled = settleStandOutRows(previous, [finding("hart", "cold", "bad"), finding("out", "out", "bad")]);
    expect(drawn(settled)).toEqual(["hart:leave", "hart:arrive", "out:stay"]);
  });

  it("keeps a row that is still closing up, and brings it back quietly if the filter returns it", () => {
    const gone = finding("b");
    const previous: StandOutRowState[] = [...rows([finding("a")]), { item: gone, motion: "leave" }];
    expect(drawn(settleStandOutRows(previous, [finding("a")]))).toEqual(["a:stay", "b:leave"]);
    expect(drawn(settleStandOutRows(previous, [finding("a"), gone]))).toEqual(["a:stay", "b:stay"]);
  });
});
