import type { MouseEvent } from "react";

/** Swap the open page when the handler is listening. A modified click keeps the address, so it can open in a new tab. */
export function openPlayerClick(event: MouseEvent<Element>, onSelect: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  onSelect();
}
