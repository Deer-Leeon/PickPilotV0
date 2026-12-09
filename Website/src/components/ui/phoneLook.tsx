"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * How shared pieces look on a phone inside a design. `plain` is the original
 * look. `studio` draws a bottom sheet with a grab handle, one title row and
 * swipe down to close (`BottomSheet`), opens menus as sheets, and gives
 * shared controls thumb-sized tap areas below 640px (`touchClass`).
 */
export type PhoneLook = "plain" | "studio";

const Look = createContext<PhoneLook>("plain");

/** Sets the phone look for everything inside, portalled sheets and menus included. */
export function PhoneLookProvider({ look, children }: { look: PhoneLook; children: ReactNode }) {
  return <Look.Provider value={look}>{children}</Look.Provider>;
}

export function usePhoneLook(): PhoneLook {
  return useContext(Look);
}

/**
 * The classes a shared control adds in the studio look, empty otherwise.
 * Pass `max-sm:` classes only, so 640px and up never changes.
 */
export function touchClass(look: PhoneLook, studioClass: string): string {
  return look === "studio" ? studioClass : "";
}
