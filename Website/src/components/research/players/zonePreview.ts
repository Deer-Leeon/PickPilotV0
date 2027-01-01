import type { PointerEvent } from "react";
import type { CourtZoneId } from "@/lib/research/broadcast/broadcastProps";

/**
 * Previews a zone while a mouse is over its row. The preview is written onto
 * the shot zones' own element, where `globals.css` reads it, so rows passing
 * under a resting pointer during a scroll do not redraw the court in React.
 * A tap also fires the pointer's enter and leave, so only a mouse counts.
 */
export function zonePreview(zone: CourtZoneId) {
  const show = (next: CourtZoneId | null) => (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const root = event.currentTarget.closest("[data-shot-zones]");
    if (!root) return;
    if (next) root.setAttribute("data-hover", next);
    else root.removeAttribute("data-hover");
  };
  return { onPointerEnter: show(zone), onPointerLeave: show(null) };
}
