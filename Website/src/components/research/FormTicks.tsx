import { cn } from "@/lib/cn";

export type FormResult = "over" | "push" | "under";

/** One small tick per recent game, oldest first: green over, red under, grey on the line. */
export function FormTicks({ results }: { results: readonly FormResult[] }) {
  if (results.length === 0) return null;
  return (
    <span className="flex shrink-0 gap-0.5" aria-hidden="true">
      {results.map((result, index) => (
        <span key={index} className={cn("h-3 w-1.5 rounded-sm", result === "over" ? "bg-good" : result === "push" ? "bg-fg-faint" : "bg-bad/70")} />
      ))}
    </span>
  );
}
