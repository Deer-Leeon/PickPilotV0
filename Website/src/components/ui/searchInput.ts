import type { KeyboardEvent } from "react";

/**
 * What a search field tells the phone's keyboard: a Search key, and no
 * autofill, autocorrect, capitals or spell check on names. Spread on the input.
 */
export const SEARCH_INPUT_PROPS = {
  type: "search",
  enterKeyHint: "search",
  autoComplete: "off",
  autoCorrect: "off",
  autoCapitalize: "none",
  spellCheck: false,
} as const;

/** The field filters as you type, so Enter only puts the keyboard away and leaves the results on screen. */
export function blurOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.blur();
}
