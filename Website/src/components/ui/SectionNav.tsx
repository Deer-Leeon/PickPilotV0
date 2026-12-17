"use client";

import { useRef, type MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { tabClass, type TabSize } from "./Tabs";
import { useKeepInRow, useScrollFades } from "./useScrollFades";

interface SectionNavProps<T extends string> {
  label: string;
  items: readonly { id: T; label: string }[];
  /** The section being read. */
  active: T | null;
  /** The element id each section is rendered with, so each shortcut is a real link. */
  elementId: (id: T) => string;
  onSelect: (id: T) => void;
  size?: TabSize;
  className?: string;
  /** Spread the shortcuts evenly across the row. */
  stretch?: boolean;
}

/**
 * Shortcuts to the sections of one page, drawn as underlined tabs. Each is a
 * link to its section, so it works without script. The underline is painted
 * from `data-reading-section` on the document (see `sectionFollow`), and this
 * component's own state keeps the same tab current once React is listening.
 * Each tab is 44px tall, and the one being read is kept scrolled into view.
 */
export function SectionNav<T extends string>({ label, items, active, elementId, onSelect, size = "md", className, stretch = false }: SectionNavProps<T>) {
  const list = useRef<HTMLElement>(null);
  const { update, fades } = useScrollFades(list);
  useKeepInRow(list, '[aria-current="location"]', active, update);
  const select = (event: MouseEvent<HTMLAnchorElement>, id: T) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onSelect(id);
  };
  return (
    <nav ref={list} data-section-nav="" onScroll={update} aria-label={label} className={cn("no-scrollbar flex items-center overflow-x-auto", !stretch && "gap-6", fades, className)}>
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${elementId(item.id)}`}
          aria-current={item.id === active ? "location" : undefined}
          onClick={(event) => select(event, item.id)}
          className={cn(tabClass(item.id === active, size), "mb-0 inline-flex h-11 shrink-0 items-center py-0", stretch && "flex-1 justify-center px-2")}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
