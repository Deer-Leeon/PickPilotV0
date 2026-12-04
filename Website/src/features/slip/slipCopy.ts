/**
 * The slip's wording, so the header button, the panel, the tab bar and the
 * screen-reader labels all say the same thing.
 */

export const SLIP_TITLE = "Research slip";

export const SLIP_EMPTY = {
  title: "Your research slip is empty",
  description: "Select any price to add it. Picks are saved on this device.",
};

/** 1 -> "1 pick", 2 -> "2 picks" */
export function pickCount(count: number): string {
  return `${count} ${count === 1 ? "pick" : "picks"}`;
}

/** "Research slip · 2 picks" */
export function slipTitle(count: number): string {
  return `${SLIP_TITLE} · ${pickCount(count)}`;
}
