import { hitRateTone, type HitRateTone } from "@/lib/research/hitRate";

const TONE: Record<HitRateTone, string> = { good: "text-good-fg", warn: "text-warn-fg", bad: "text-bad-fg" };

/** The text colour of a hit rate. */
export function rateToneClass(rate: number): string {
  return TONE[hitRateTone(rate)];
}
