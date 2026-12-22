import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SampleLine } from "@/data/types";
import { SampleFigures } from "./SampleFigures";

function render(line: SampleLine) {
  return renderToStaticMarkup(createElement(SampleFigures, { line, layout: "rows" }));
}

describe("SampleFigures rows", () => {
  it("lists each label before its value, in order", () => {
    const html = render({ games: 10, averages: { pts: 24.5, reb: 7.1, ast: 3 } } as SampleLine);
    const pairs = [...html.matchAll(/<dt[^>]*>([^<]+)<\/dt><dd[^>]*>([^<]+)<\/dd>/g)].map((match) => [match[1], match[2]]);
    expect(pairs.map(([label]) => label)).toEqual(["PTS", "REB", "AST"]);
    expect(pairs[0][1]).toContain("24.5");
    expect(pairs[2][1]).toContain("3");
  });

  it("draws the labels and values in the selected ink on a selected card", () => {
    const html = renderToStaticMarkup(
      createElement(SampleFigures, { line: { games: 10, averages: { pts: 24.5, reb: 7.1, ast: 3 } } as SampleLine, layout: "rows", selected: true }),
    );
    expect(html).toContain("text-selected-fg");
    expect(html).not.toContain("text-fg-subtle");
  });

  it("says there are no games instead of showing zeroes", () => {
    const html = render({ games: 0, averages: null });
    expect(html).toContain("No games");
    expect(html).not.toContain("<dd");
    expect(html).not.toMatch(/>0(\.0)?</);
  });
});
