import { expect, it } from "vitest";
import { packStandOuts, standOutsIn } from "./packStandOuts";
import type { StandOut } from "./standOut";

const item = (id: string): StandOut => ({ id, tone: "good", subject: "Boston", figure: "5/5", text: id, href: "/x", targets: [] });

it("writes an equal finding once and gives every list back", () => {
  const lists = { a: [item("1"), item("2")], b: [item("2")], c: [] };
  const packed = packStandOuts(lists);
  expect(packed.items).toHaveLength(2);
  expect(standOutsIn(packed, "a")).toEqual(lists.a);
  expect(standOutsIn(packed, "b")).toEqual(lists.b);
  expect(standOutsIn(packed, "c")).toEqual([]);
  expect(standOutsIn(packed, "none")).toEqual([]);
});
