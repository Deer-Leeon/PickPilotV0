import type { PointerEvent } from "react";

/**
 * Only a mouse lights what it passes over. On a phone a tap fires the hover
 * events first, and iOS treats one that changes the page as the whole tap, so
 * the choice would take a second tap.
 */
export const byMouse = (event: PointerEvent) => event.pointerType === "mouse";
