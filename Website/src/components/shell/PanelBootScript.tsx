"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";
import { PANEL_BOOT_SCRIPT } from "./panelBoot";

/**
 * Marks a docked panel the user left open before the first paint, so the page
 * does not jump. The script is inserted into the server HTML only. A script
 * tag returned from render is never run on the client.
 */
export function PanelBootScript() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: PANEL_BOOT_SCRIPT }} />;
  });
  return null;
}
