import { cn } from "@/lib/cn";

/** Opens and closes the rows folded under a list: "Show 3 more", then "Show fewer". */
export function ShowMoreButton({
  open,
  folded,
  controls,
  onToggle,
  className,
}: {
  open: boolean;
  /** How many rows the fold holds. */
  folded: number;
  /** The id of the list it opens. */
  controls: string;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      className={cn("tap-target rounded-md px-1 text-label font-medium text-fg-muted transition hover:text-fg", className)}
    >
      {open ? "Show fewer" : `Show ${folded} more`}
    </button>
  );
}
