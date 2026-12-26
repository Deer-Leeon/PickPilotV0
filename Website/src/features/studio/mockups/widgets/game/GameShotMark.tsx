import { cn } from "@/lib/cn";

/** A make is a filled mark. A miss is an X. The court and its legend use this pair. */
export function GameShotMark({
  result,
  className,
}: {
  result: "make" | "miss";
  className?: string;
}) {
  return (
    <span
      aria-label={result === "make" ? "Make" : "Miss"}
      className={cn("inline-flex size-3.5 shrink-0 items-center justify-center", result === "make" ? "text-good-fg" : "text-bad-fg", className)}
    >
      {result === "make" ? (
        <span className="size-2 rounded-full bg-current" />
      ) : (
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
          <path d="M2.2 2.2 L9.8 9.8 M9.8 2.2 L2.2 9.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
