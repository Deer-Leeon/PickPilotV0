"use client";

import { useEffect } from "react";

/** iOS Safari applies `:active` only on a page that listens for touches, so the pressed fills need one listener. */
export function usePressFeedback() {
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);
}
