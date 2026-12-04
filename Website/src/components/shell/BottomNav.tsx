"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavIndex } from "@/data/types";
import { cn } from "@/lib/cn";
import { SlipIcon } from "./icons";
import { activeClassicNav, classicNavItems, useClassicNavItems, type ClassicNavItem } from "./navItems";
import { PanelButton, SlipCount } from "./PanelButton";
import { StandOutsMark } from "./StandOutsMark";

interface NavProps {
  league: string;
  nav: NavIndex;
}

/** As in the rail: the page in view, or the sheet that is open, is filled; Leaders is quieter than the rest. */
const tabClass = (active: boolean, secondary = false) =>
  cn(
    "flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-caption whitespace-nowrap transition",
    active
      ? "bg-raised font-semibold text-fg shadow"
      : secondary
        ? "font-medium text-fg-subtle hover:bg-tint hover:text-fg-soft"
        : "font-medium text-fg-muted hover:bg-tint hover:text-fg-soft",
  );

/**
 * Phone navigation along the bottom edge, in the rail's order: Games and
 * Players, then a smaller Leaders, then Stand Outs and the slip, which the
 * top bar holds from 768px up and which open as sheets here.
 */
export function BottomNav({ league, nav }: NavProps) {
  return (
    <nav aria-label="Main" className="z-30 shrink-0 select-none border-t border-border bg-inset px-1.5 pt-1 pb-safe md:hidden">
      <div className="flex gap-1 pb-1">
        <Suspense fallback={<TabLinks items={classicNavItems(league)} />}>
          <TabsFromUrl league={league} nav={nav} />
        </Suspense>
        <PanelButton view="standOuts" className={(open) => tabClass(open)}>
          <StandOutsMark className="h-5" />
          <span>Stand Outs</span>
        </PanelButton>
        <PanelButton view="slip" className={(open) => tabClass(open)}>
          <SlipIcon className="size-5" />
          <span>
            Slip <SlipCount />
          </span>
        </PanelButton>
      </div>
    </nav>
  );
}

function TabsFromUrl({ league, nav }: NavProps) {
  return <TabLinks items={useClassicNavItems(league, nav)} />;
}

function TabLinks({ items }: { items: readonly ClassicNavItem[] }) {
  const active = activeClassicNav(usePathname());
  return items.map(({ id, label, href, Icon, secondary }) => (
    <Link key={id} href={href} aria-current={id === active ? "page" : undefined} className={tabClass(id === active, secondary)}>
      <Icon className={secondary ? "size-4" : "size-5"} />
      <span>{label}</span>
    </Link>
  ));
}
