"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";
import { CLEAR_FILTERS_SCRIPT } from "./clearFiltersBoot";

/**
 * Puts the filter reset in the server HTML. A script tag returned from render
 * is never run; this inserts one the browser runs as the page parses, so
 * Clear all works before React attaches.
 */
export function ClearFiltersScript() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: CLEAR_FILTERS_SCRIPT }} />;
  });
  return null;
}
