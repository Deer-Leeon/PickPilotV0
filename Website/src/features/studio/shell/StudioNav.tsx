"use client";

import { Suspense, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SlipIcon } from "@/components/shell/icons";
import { SlipCount } from "@/components/shell/PanelButton";
import type { ShellGame, SlateDate } from "@/data/types";
import { scrollPageToTop } from "@/hooks/useScrollMemory";
import { cn } from "@/lib/cn";
import { pagePlace } from "@/lib/navPending";
import { StudioPanelButton } from "./StudioPanelButtons";
import { useStudioPending } from "./StudioPending";
import { activeStudioNav, studioNavItems, useStudioNavItems, type StudioNavItem } from "./studioNavItems";

interface StudioNavProps {
  league: string;
  dates: readonly SlateDate[];
  games: readonly ShellGame[];
}

/**
 * The rail beside the page from 768px up: Games and Players, then a smaller
 * Leaders. Until the URL has been read the links open tonight's pages, so the
 * rail is already in the server HTML.
 */
export function StudioRail(props: StudioNavProps) {
  return (
    <nav aria-label="Studio" className="relative z-30 hidden w-16 shrink-0 flex-col gap-1 border-r border-border bg-panel py-3 md:flex">
      <Suspense fallback={<RailLinks items={studioNavItems(props.league)} />}>
        <RailFromUrl {...props} />
      </Suspense>
    </nav>
  );
}

/**
 * The phone tab bar: Games, Players, Leaders and the slip with its count. The
 * tabs are 56px tall and the bar grows below them by the home indicator's room.
 */
export function StudioTabBar(props: StudioNavProps) {
  return (
    <nav aria-label="Studio" data-tab-bar className="relative z-30 flex shrink-0 border-t border-border bg-panel pb-safe md:hidden">
      <Suspense fallback={<TabLinks items={studioNavItems(props.league)} />}>
        <TabsFromUrl {...props} />
      </Suspense>
      <StudioPanelButton
        view="slip"
        bare
        className={(open) => cn("flex h-14 flex-1 flex-col items-center justify-center gap-1 text-caption transition-colors active:bg-raised", open ? "font-semibold text-accent-fg" : "font-medium text-fg-muted")}
      >
        <SlipIcon className="size-5" />
        <span>
          Slip <SlipCount />
        </span>
      </StudioPanelButton>
    </nav>
  );
}

function RailFromUrl({ league, dates, games }: StudioNavProps) {
  return <RailLinks items={useStudioNavItems(league, dates, games)} />;
}

function TabsFromUrl({ league, dates, games }: StudioNavProps) {
  return <TabLinks items={useStudioNavItems(league, dates, games)} />;
}

/**
 * The tab that is current: the page a tapped link is opening, at once, then the
 * page in view. Tapping the tab already open scrolls its page back to the top.
 */
function useCurrentTab() {
  const pathname = usePathname();
  const { href } = useStudioPending();
  const onTap = (event: MouseEvent<HTMLAnchorElement>) => {
    if (pagePlace(new URL(event.currentTarget.href)) !== pagePlace(window.location)) return;
    event.preventDefault();
    scrollPageToTop();
  };
  return { active: activeStudioNav(href ?? pathname), onTap };
}

function RailLinks({ items }: { items: readonly StudioNavItem[] }) {
  const { active, onTap } = useCurrentTab();
  return items.map((item) => {
    const current = item.id === active;
    return (
      <Link
        key={item.id}
        href={item.href}
        prefetch={item.id === "leaders" ? "auto" : true}
        onClick={onTap}
        aria-current={current ? "page" : undefined}
        className={cn(
          "mx-1.5 flex flex-col items-center gap-1 rounded-lg py-2",
          item.secondary ? "mt-3 text-caption" : "text-caption font-medium",
          current ? "bg-accent-soft font-semibold text-accent-fg" : item.secondary ? "text-fg-subtle hover:bg-raised hover:text-fg active:bg-raised" : "text-fg-muted hover:bg-raised hover:text-fg active:bg-raised",
        )}
      >
        <item.Icon className={item.secondary ? "size-4" : "size-5"} />
        <span>{item.label}</span>
      </Link>
    );
  });
}

function TabLinks({ items }: { items: readonly StudioNavItem[] }) {
  const { active, onTap } = useCurrentTab();
  return items.map((item) => (
    <Link
      key={item.id}
      href={item.href}
      prefetch={item.id === "leaders" ? "auto" : true}
      onClick={onTap}
      aria-current={item.id === active ? "page" : undefined}
      className={cn(
        "flex h-14 flex-1 flex-col items-center justify-center gap-1 text-caption transition-colors active:bg-raised",
        item.id === active ? "font-semibold text-accent-fg" : "font-medium text-fg-muted",
      )}
    >
      <item.Icon className="size-5" />
      <span>{item.label}</span>
    </Link>
  ));
}
