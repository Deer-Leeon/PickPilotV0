"use client";

import { useState, type KeyboardEvent } from "react";

/**
 * Arrow keys, Enter and Escape in a field that walks a list under it. The
 * arrows wrap at the ends. `start` is -1 for a list with nothing highlighted.
 */
export function useListKeys<T>({
  items,
  start = 0,
  onPick,
  onMove,
  onEscape,
}: {
  items: readonly T[];
  start?: number;
  onPick: (item: T) => void;
  onMove?: () => void;
  onEscape: (event: KeyboardEvent<HTMLInputElement>) => void;
}) {
  const [active, setActive] = useState(start);
  const reset = () => setActive(start);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      onMove?.();
      setActive((index) => {
        if (items.length === 0) return start;
        const down = event.key === "ArrowDown";
        if (index < 0) return down ? 0 : items.length - 1;
        return (index + (down ? 1 : -1) + items.length) % items.length;
      });
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = items[active];
      if (item !== undefined) onPick(item);
      else event.currentTarget.blur();
    } else if (event.key === "Escape") {
      onEscape(event);
    }
  };

  return { active, setActive, reset, onKeyDown };
}
