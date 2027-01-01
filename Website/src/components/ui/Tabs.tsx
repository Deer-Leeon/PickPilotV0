"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { touchClass, usePhoneLook } from "./phoneLook";
import { useKeepInRow, useScrollFades } from "./useScrollFades";

const TOUCH = "max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:justify-center";

export type TabSize = "sm" | "md";

/**
 * The underlined tab. The underline is the one line that marks where you are.
 * The tab stays inside its row: a row that can move even 1px up or down takes
 * the whole scroll gesture, and the page under it stands still.
 */
export const tabClass = (active: boolean, size: TabSize = "sm") =>
  cn(
    "select-none whitespace-nowrap rounded-t-md border-b-2 py-2.5 transition",
    size === "sm" ? "text-label" : "text-body",
    active ? "border-indicator font-semibold text-fg" : "border-transparent font-medium text-fg-muted hover:text-fg-soft active:bg-tint",
  );

interface ButtonTabsProps<T extends string> {
  label: string;
  /** `short` is drawn in place of `label` on a card narrower than 28rem. */
  tabs: readonly { value: T; label: string; short?: string }[];
  value: T;
  onChange: (value: T) => void;
  /** The address for that tab. A plain click still calls `onChange` and stays on this page. */
  hrefFor?: (value: T) => string;
  className?: string;
  /** Spread the tabs evenly across the full width. */
  stretch?: boolean;
  size?: TabSize;
}

/**
 * Underlined tabs that switch content within a page. When they overflow, the
 * selected tab is kept scrolled into view and the side with more tabs fades.
 */
export function ButtonTabs<T extends string>({ label, tabs, value, onChange, hrefFor, className, stretch, size }: ButtonTabsProps<T>) {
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
        const tabClassName = cn(tabClass(active, size), touch, stretch && "flex-1 px-2 text-center", tab.short && "@max-md:inline-flex @max-md:min-w-11 @max-md:justify-center");
        const named = tab.short ? tab.label : undefined;
        const text = tab.short ? (
          <>
            <span className="@md:hidden">{tab.short}</span>
            <span className="@max-md:hidden">{tab.label}</span>
          </>
        ) : (
          tab.label
        );
        return hrefFor ? (
          <a
            key={tab.value}
            href={hrefFor(tab.value)}
            role="tab"
            aria-label={named}
            aria-selected={active}
            onClick={(event) => openPlayerClick(event, () => onChange(tab.value))}
            className={tabClassName}
          >
            {text}
          </a>
        ) : (
          <button key={tab.value} type="button" role="tab" aria-label={named} aria-selected={active} onClick={() => onChange(tab.value)} className={tabClassName}>
            {text}
          </button>
        );
      })}
    </div>
  );
}
