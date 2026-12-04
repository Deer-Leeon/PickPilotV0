/** What the chart's marks mean, and how to open a bar's box score. */
export function ChartLegend({ line, trendLabel }: { line: number; trendLabel: string | null }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-caption text-fg-muted">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 border-t border-dashed border-fg" /> Prop line ({line})
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="size-2.5 rounded-xs bg-good" /> Over hit
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="size-2.5 rounded-xs bg-bad" /> Under miss
        </span>
        {trendLabel ? (
          <span className="flex items-center gap-1.5 whitespace-nowrap text-fg-soft">
            <span className="inline-block size-2.5 rounded-full border-2 border-good-fg" /> {trendLabel}
          </span>
        ) : null}
      </div>
      <span className="text-fg-subtle">
        <span className="hidden sm:inline">Hover</span>
        <span className="sm:hidden">Tap</span> any bar for box score splits
      </span>
    </div>
  );
}
