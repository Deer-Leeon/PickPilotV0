import type { KeyboardEvent } from "react";

/** Enter or Space chooses the game in place. A click the handler never sees still follows the address. */
export function chooseFromKey(event: KeyboardEvent<Element>, choose: () => void) {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  choose();
}
