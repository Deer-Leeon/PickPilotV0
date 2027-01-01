"use client";

import { useEffect } from "react";
import { isTypingTarget } from "@/lib/isTypingTarget";

interface StepKeysOptions {
  /** The list the arrows move through, in screen order. */
  ids: readonly string[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Past the last item comes the first again. Otherwise the arrows stop at the ends. */
  wrap?: boolean;
  /** 1–9 jump straight to that item. */
  digits?: boolean;
  enabled?: boolean;
}

/** Up and down arrows step through a list. They do nothing while typing. */
export function useStepKeys({ ids, selectedId, onSelect, wrap = false, digits = false, enabled = true }: StepKeysOptions) {
  const list = ids.join("\n");
  useEffect(() => {
    if (!enabled) return;
    const order = list.split("\n").filter(Boolean);
    const onKey = (event: KeyboardEvent) => {
      // A menu that moved through its own rows has already used the key.
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      if (digits && /^[1-9]$/.test(event.key)) {
        const next = order[Number(event.key) - 1];
        if (!next) return;
        event.preventDefault();
        onSelect(next);
        return;
      }
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown" || order.length === 0) return;
      event.preventDefault();
      const index = order.indexOf(selectedId ?? "");
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = wrap
        ? index < 0 ? undefined : order[(index + step + order.length) % order.length]
        : order[step > 0 ? (index < 0 ? 0 : index + 1) : index <= 0 ? -1 : index - 1];
      if (next && next !== selectedId) onSelect(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [list, selectedId, onSelect, wrap, digits, enabled]);
}
