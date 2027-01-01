import type { KeyboardEvent } from "react";

/** Up and down move between the links and buttons in the list. */
export function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  walk(event, "a, button");
}

/** The same, between the elements `selector` finds. */
export function walk(event: KeyboardEvent<HTMLElement>, selector: string) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)];
  const index = items.indexOf(document.activeElement as HTMLElement);
  const step = event.key === "ArrowDown" ? 1 : -1;
  items[(index + step + items.length) % items.length]?.focus();
  event.preventDefault();
}
