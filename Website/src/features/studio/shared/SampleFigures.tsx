import type { SampleLine } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatAverage as formatOne } from "@/lib/format";

const LABELS = [
  ["pts", "PTS"],
  ["reb", "REB"],
  ["ast", "AST"],
] as const;

/**
 * Points, rebounds and assists for one sample. No games in it reads as words, never zeroes.
 * `rows` sits in a card marked `@container`: a label-and-value line each while
 * the card is under 6.75rem, the three-column `stack` from there. `selected` draws
 * the stacked layouts in the selected fill's ink. `digits={0}` writes one game's line as whole numbers.
 */
export function SampleFigures({
  line,
  layout,
  selected = false,
  digits = 1,
}: {
  line: SampleLine;
  layout: "stack" | "rows" | "inline" | "grid";
  selected?: boolean;
  digits?: 0 | 1;
}) {
  const formatAverage = (value: number) => (digits === 0 ? String(Math.round(value)) : formatOne(value));
  if (!line.averages) {
    return <p className={cn(layout === "stack" || layout === "rows" ? "mt-3" : "", "text-caption", selected ? "text-selected-fg" : "text-fg-muted")}>No games</p>;
  }
  const averages = line.averages;
  if (layout === "inline") {
    return (
      <span className="mt-1 block text-caption whitespace-nowrap text-fg tabular-nums">
        {LABELS.map(([key, label], index) => (
          <span key={key}>
            {index > 0 ? " " : null}
            <span className="text-fg-subtle">{label} </span>
            {formatAverage(averages[key])}
          </span>
        ))}
      </span>
    );
  }
  if (layout === "grid") {
    return (
      <div className="grid w-full grid-cols-3 gap-6 text-center tabular-nums sm:w-auto">
        {LABELS.map(([key, label]) => (
          <div key={key} className="min-w-12">
            <p className="text-body font-semibold text-fg">{formatAverage(averages[key])}</p>
            <p className="text-caption text-fg-subtle">{label}</p>
          </div>
        ))}
      </div>
    );
  }
  const rows = layout === "rows";
  return (
    <dl
      className={cn(
        "mt-3 grid w-full text-label tabular-nums",
        rows ? "grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5 @[6.75rem]:grid-cols-3 @[6.75rem]:gap-0 @[6.75rem]:text-center" : "grid-cols-3 text-center",
      )}
    >
      {LABELS.map(([key, label]) => (
        <div key={key} className={cn("min-w-0", rows && "contents @[6.75rem]:block")}>
          <dt className={selected ? "text-selected-fg" : "text-fg-subtle"}>{label}</dt>
          <dd className={cn("font-semibold", selected ? "text-selected-fg" : "text-fg", rows && "text-right @[6.75rem]:text-center")}>{formatAverage(averages[key])}</dd>
        </div>
      ))}
    </dl>
  );
}
