import { cn } from "@/lib/cn";

export type DataSource = "pulled" | "mock";

const LABEL: Record<DataSource, string> = {
  pulled: "From BallDontLie",
  mock: "Mock data",
};

/** An 8px light. Green is a block from a pull. Red is a block that is still made up. */
export function SourceMark({ source, label }: { source: DataSource; label?: string }) {
  return (
    <span
      role="img"
      aria-label={label ?? LABEL[source]}
      className={cn("inline-block size-2 shrink-0 align-middle rounded-full", source === "pulled" ? "bg-good" : "bg-bad")}
    />
  );
}
