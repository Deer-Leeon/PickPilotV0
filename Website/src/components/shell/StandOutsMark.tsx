import { cn } from "@/lib/cn";

/** Classic's sign for Stand Outs: a green and a red dot, for the good and the bad. */
export function StandOutsMark({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex items-center justify-center gap-0.5", className)}>
      <span className="size-2 rounded-full bg-good-fg" />
      <span className="size-2 rounded-full bg-bad-fg" />
    </span>
  );
}
