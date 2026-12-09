import { cn } from "@/lib/cn";

/** The label that marks the best line. */
export function BestTag({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("rounded-full bg-good px-1.5 text-caption font-semibold text-canvas", className)}>
      Best
    </span>
  );
}
