"use client";

import { useRef, type MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { tabClass, type TabSize } from "./Tabs";
import { useScrollFades } from "./useScrollFades";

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
 * link to its section, so it works without script; with it, the page does
 * the scrolling and the underline follows what is being read.
 */
export function SectionNav<T extends string>({ label, items, active, elementId, onSelect, size = "md", className, stretch = false }: SectionNavProps<T>) {
  const list = useRef<HTMLElement>(null);
  const { update, fades } = useScrollFades(list);
  const select = (event: MouseEvent<HTMLAnchorElement>, id: T) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onSelect(id);
  };
  return (
    <nav ref={list} onScroll={update} aria-label={label} className={cn("no-scrollbar flex items-center overflow-x-auto", !stretch && "gap-6", fades, className)}>
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${elementId(item.id)}`}
          aria-current={item.id === active ? "location" : undefined}
          onClick={(event) => select(event, item.id)}
          className={cn(tabClass(item.id === active, size), stretch && "flex-1 px-2 text-center")}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
