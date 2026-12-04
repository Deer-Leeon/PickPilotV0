"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SlipIcon } from "@/components/shell/icons";
import { SlipCount } from "@/components/shell/PanelButton";
import type { Game, SlateDate } from "@/data/types";
import { cn } from "@/lib/cn";
import { BroadcastPanelButton } from "./BroadcastPanelButton";
import { activeBroadcastNav, broadcastNavItems, useBroadcastNavItems, type BroadcastNavItem } from "./broadcastNavItems";

interface BroadcastNavProps {
  league: string;
  dates: readonly SlateDate[];
  games: readonly Game[];
}

/**
 * The rail beside the page from 768px up: Games and Players, then a smaller
 * Leaders. Until the URL has been read the links open tonight's pages, so the
 * rail is already in the server HTML.
 */
export function BroadcastRail(props: BroadcastNavProps) {
  return (
    <nav aria-label="Command center" className="relative z-50 hidden w-24 shrink-0 flex-col gap-1 border-r border-border bg-canvas py-3 md:flex">
      <Suspense fallback={<RailLinks items={broadcastNavItems(props.league)} />}>
        <RailFromUrl {...props} />
      </Suspense>
    </nav>
  );
}

/** The phone tab bar: Games, Players, Leaders and the slip with its count. */
export function BroadcastTabBar(props: BroadcastNavProps) {
  return (
    <nav aria-label="Command center" className="relative z-50 shrink-0 border-t border-border bg-canvas pb-safe md:hidden">
      <div className="flex h-14">
        <Suspense fallback={<TabLinks items={broadcastNavItems(props.league)} />}>
          <TabsFromUrl {...props} />
        </Suspense>
        <BroadcastPanelButton
          view="slip"
          bare
          className={(open) => cn("flex flex-1 flex-col items-center justify-center gap-1 text-caption", open ? "font-semibold text-accent" : "font-medium text-fg-muted")}
        >
          <SlipIcon className="size-5" />
          <span>
            Slip <SlipCount />
          </span>
        </BroadcastPanelButton>
      </div>
    </nav>
  );
}

function RailFromUrl({ league, dates, games }: BroadcastNavProps) {
  return <RailLinks items={useBroadcastNavItems(league, dates, games)} />;
}

function TabsFromUrl({ league, dates, games }: BroadcastNavProps) {
  return <TabLinks items={useBroadcastNavItems(league, dates, games)} />;
}

function RailLinks({ items }: { items: readonly BroadcastNavItem[] }) {
  const active = activeBroadcastNav(usePathname());
  return items.map((item) => {
    const current = item.id === active;
    return (
      <Link
        key={item.id}
        href={item.href}
        aria-current={current ? "page" : undefined}
        className={cn(
          "mx-1 flex flex-col items-center gap-1 rounded-lg px-1 py-2 transition",
          item.secondary ? "mt-3 text-caption" : "text-caption font-medium",
          current ? "bg-control font-semibold text-accent" : item.secondary ? "text-fg-subtle hover:bg-tint hover:text-fg" : "text-fg-muted hover:bg-tint hover:text-fg",
        )}
      >
        <item.Icon className={item.secondary ? "size-4" : "size-5"} />
        <span>{item.label}</span>
      </Link>
    );
  });
}

function TabLinks({ items }: { items: readonly BroadcastNavItem[] }) {
  const active = activeBroadcastNav(usePathname());
  return items.map((item) => (
    <Link
      key={item.id}
      href={item.href}
      aria-current={item.id === active ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-1 text-caption",
        item.id === active ? "font-semibold text-accent" : "font-medium text-fg-muted",
      )}
    >
      <item.Icon className="size-5" />
      <span>{item.label}</span>
    </Link>
  ));
}
