import { cn } from "@/lib/cn";

/** A filled Live pill. The dot pulses unless the reader asked for less motion. */
export function StudioLiveMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-good/15 px-1.5 py-0.5 text-caption font-semibold leading-none text-good-fg", className)}>
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-good animate-live-dot motion-reduce:animate-none" />
      Live
    </span>
  );
}
