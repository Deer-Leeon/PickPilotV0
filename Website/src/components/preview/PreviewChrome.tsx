"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { HeaderChoiceGroup, HeaderPillGroup, headerPillClass } from "@/components/shell/HeaderChoiceGroup";
import { cn } from "@/lib/cn";
import { previewStyle, styleSwitchHref, type PreviewStyle } from "@/lib/preview";

const STYLES: { id: PreviewStyle; label: string }[] = [
  { id: "studio", label: "Studio" },
  { id: "broadcast", label: "Broadcast" },
];

/** The wordmark. It returns to this style's Games page. */
export function PreviewWordmark({ href, className }: { href: string; className?: string }) {
  return (
    <Link href={href} className={cn("shrink-0 text-body font-bold tracking-tight", className)}>
      PickPilot
    </Link>
  );
}

/** Studio stays on this page. Broadcast opens the full map. */
export function PreviewStyleSwitch({ tone, bare = false }: { tone: PreviewStyle; bare?: boolean }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const current = previewStyle(pathname);
  const choices = STYLES.map((style) => {
    const selected = style.id === current;
    return (
      <Link
        key={style.id}
        href={styleSwitchHref(style.id, pathname, search)}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "font-semibold whitespace-nowrap",
          bare ? headerPillClass(selected) : cn("rounded-full px-2.5 py-1", selected ? selectedClass(tone) : idleClass()),
        )}
      >
        {style.label}
      </Link>
    );
  });
  if (bare) return <HeaderPillGroup label="Styles">{choices}</HeaderPillGroup>;
  return (
    <HeaderChoiceGroup label="Styles" labelClassName="hidden sm:inline">
      {choices}
    </HeaderChoiceGroup>
  );
}

/** The blur lock is off. Every page stays open. */
export function PreviewCover() {
  return null;
}

/** Every page stays open. */
export function PreviewLock({ children }: { children: ReactNode }) {
  return children;
}

/** Studio and Broadcast take every colour from their theme scope. Classic keeps its white chosen pill. */
function selectedClass(tone: PreviewStyle): string {
  return tone === "classic" ? "bg-fg text-canvas" : "bg-selected text-selected-fg";
}

function idleClass(): string {
  return "text-fg-muted hover:text-fg-soft";
}
