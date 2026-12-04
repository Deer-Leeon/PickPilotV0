import type { SlateCellLook } from "@/components/research/SlateOddsCell";

/** Broadcast's price tile: mono figures on the inset shade. Game lines and prop prices both use it. */
export const BROADCAST_ODDS: SlateCellLook = {
  tile: "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-mono text-label",
  rest: "bg-inset text-fg hover:bg-active",
  empty: "rounded-lg bg-inset/50",
  bookBelow: true,
};
