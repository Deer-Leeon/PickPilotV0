"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";
import { SECTION_FOLLOW_SCRIPT } from "./sectionFollow";

/**
 * Puts the section underline in the server HTML. A script tag returned from
 * render is never run; this inserts one the browser runs as the page parses,
 * so the line can move before React attaches.
 */
export function SectionFollowScript() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: SECTION_FOLLOW_SCRIPT }} />;
  });
  return null;
}
