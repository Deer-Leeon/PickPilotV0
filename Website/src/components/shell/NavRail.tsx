"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavIndex } from "@/data/types";
import { cn } from "@/lib/cn";
import { activeClassicNav, classicNavItems, useClassicNavItems, type ClassicNavItem } from "./navItems";

interface NavProps {
  league: string;
  nav: NavIndex;
}

/**
 * Desktop navigation down the left edge: Games and Players, then a smaller
 * Leaders. Until the URL has been read the links open tonight's pages, so the
 * rail is already in the server HTML.
 */
export function NavRail({ league, nav }: NavProps) {
  return (
    <nav aria-label="Main" className="z-20 hidden w-16 shrink-0 select-none flex-col gap-3 border-r border-border bg-inset px-2 py-4 md:flex">
      <Suspense fallback={<RailLinks items={classicNavItems(league)} />}>
        <RailFromUrl league={league} nav={nav} />
      </Suspense>
    </nav>
  );
}

function RailFromUrl({ league, nav }: NavProps) {
  return <RailLinks items={useClassicNavItems(league, nav)} />;
}

function RailLinks({ items }: { items: readonly ClassicNavItem[] }) {
  const active = activeClassicNav(usePathname());
  return items.map(({ id, label, href, Icon, secondary }) => {
    const current = id === active;
    return (
      <Link
        key={id}
        href={href}
        aria-current={current ? "page" : undefined}
        className={cn(
          "flex w-full flex-col items-center gap-1 rounded-xl text-caption transition",
          secondary ? "mt-3 py-2" : "py-2.5",
          current
            ? "bg-raised font-semibold text-fg shadow"
            : secondary
              ? "font-medium text-fg-subtle hover:bg-tint hover:text-fg-soft"
              : "font-medium text-fg-muted hover:bg-tint hover:text-fg-soft",
        )}
      >
        <Icon className={secondary ? "size-3.5" : "size-4"} />
        <span>{label}</span>
      </Link>
    );
  });
}
