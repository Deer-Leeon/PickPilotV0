import type { ReactNode } from "react";
import type { Grade } from "@/data/types";
import { cn } from "@/lib/cn";
import { gradeTone, type Tone } from "@/lib/research/grades";

export type BadgeTone = Tone | "warn";

const TONES: Record<BadgeTone, string> = {
  good: "bg-good/10 text-good-fg",
  bad: "bg-bad/10 text-bad-fg",
  warn: "bg-warn-fg/10 text-warn-fg",
  neutral: "bg-tint text-fg-soft",
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

/** A small mono label: rank, grade, status, count. A tinted fill, no outline. */
export function Badge({ tone = "neutral", children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        // The transparent border is spacing only: it keeps the badge the size callers already tune their padding for.
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded border border-transparent px-1.5 py-0.5 font-mono text-caption font-semibold leading-none",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

interface GradeBadgeProps {
  grade: Grade;
  className?: string;
}

export function GradeBadge({ grade, className }: GradeBadgeProps) {
  return (
    <Badge tone={gradeTone(grade)} className={cn("min-w-6", className)}>
      {grade}
    </Badge>
  );
}
