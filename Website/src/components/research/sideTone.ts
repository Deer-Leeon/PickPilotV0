/** The tint of a prop's two sides: green over, red under. */
export const SIDE_TONE = {
  over: "bg-good/15 text-good-fg",
  under: "bg-bad/15 text-bad-fg",
} as const;

/** The same on a price that can be pressed. */
export const SIDE_TONE_PRESS = {
  over: `${SIDE_TONE.over} hover:bg-good/25 active:bg-good/25`,
  under: `${SIDE_TONE.under} hover:bg-bad/25 active:bg-bad/25`,
} as const;
