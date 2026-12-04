import { cn } from "@/lib/cn";

const LEGEND = "Best line for that market";

/** The label that marks the best line. The legend draws the same tag. */
export function BestTag({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("rounded-full bg-good px-1.5 text-caption font-semibold text-canvas", className)}>
      Best
    </span>
  );
}

/** The one line that explains the Best tag on a price. */
export function BestLineLegend({ className }: { className?: string }) {
  return (
    <p className={cn("flex min-w-0 items-center gap-1.5 text-caption text-fg-muted", className)}>
      <BestTag className="shrink-0" />
      <span className="min-w-0">{LEGEND}</span>
    </p>
  );
}
