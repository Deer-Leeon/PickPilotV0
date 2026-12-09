"use client";

import Link from "next/link";
import { useRef } from "react";
import { cn } from "@/lib/cn";
import { touchClass, usePhoneLook } from "./phoneLook";
import { useKeepInRow, useScrollFades } from "./useScrollFades";

const TOUCH = "max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:justify-center";

export type TabSize = "sm" | "md";

/** The underlined tab. The underline is the one line that marks where you are. */
export const tabClass = (active: boolean, size: TabSize = "sm") =>
  cn(
    "-mb-px select-none whitespace-nowrap rounded-t-md border-b-2 py-2.5 transition",
    size === "sm" ? "text-label" : "text-body",
    active ? "border-indicator font-semibold text-fg" : "border-transparent font-medium text-fg-muted hover:text-fg-soft active:bg-tint",
  );

interface LinkTabsProps {
  label: string;
  tabs: readonly { href: string; label: string; active: boolean }[];
  className?: string;
}

/** Underlined tabs where each tab is its own page. When they overflow, the side with more tabs fades. */
export function LinkTabs({ label, tabs, className }: LinkTabsProps) {
  const list = useRef<HTMLElement>(null);
  const { update, fades } = useScrollFades(list);
  const touch = touchClass(usePhoneLook(), TOUCH);
  return (
    <nav ref={list} onScroll={update} aria-label={label} className={cn("no-scrollbar flex items-center gap-7 overflow-x-auto", fades, className)}>
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={tab.active ? "page" : undefined} className={cn(tabClass(tab.active), touch)}>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

interface ButtonTabsProps<T extends string> {
  label: string;
  tabs: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** Spread the tabs evenly across the full width. */
  stretch?: boolean;
  size?: TabSize;
}

/**
 * Underlined tabs that switch content within a page. When they overflow, the
 * selected tab is kept scrolled into view and the side with more tabs fades.
 */
export function ButtonTabs<T extends string>({ label, tabs, value, onChange, className, stretch, size }: ButtonTabsProps<T>) {
  const list = useRef<HTMLDivElement>(null);
  const { update, fades } = useScrollFades(list);
  useKeepInRow(list, '[aria-selected="true"]', value, update);
  const touch = touchClass(usePhoneLook(), TOUCH);
  return (
    <div
      ref={list}
      role="tablist"
      aria-label={label}
      onScroll={update}
      className={cn("no-scrollbar flex items-center overflow-x-auto", !stretch && "gap-6", fades, className)}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(tabClass(active, size), touch, stretch && "flex-1 px-2 text-center")}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
