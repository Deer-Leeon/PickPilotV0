import type { BadgeTone } from "@/components/ui/Badge";
import type { StarterStatus } from "@/lib/research/availability";

/** The badge fill for each status on the report, and for a starter it does not list. */
export const STATUS_TONE: Record<StarterStatus, BadgeTone> = {
  OUT: "bad",
  DOUBTFUL: "bad",
  QUESTIONABLE: "warn",
  PROBABLE: "good",
  ACTIVE: "neutral",
};
