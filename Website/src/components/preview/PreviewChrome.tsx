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

/**
 * A placeholder for the PickPilot logo, which does not exist yet: the
 * favicon's tile and rising arrow (`app/icon.svg`, a placeholder too). Swap
 * both for the official mark once there is one; `data-placeholder="logo"`
 * finds every stand-in.
 */
export function PlaceholderMark({ className }: { className?: string }) {
  return (
    <span data-placeholder="logo" aria-hidden="true" className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg bg-card", className)}>
      <svg viewBox="0 0 32 32" className="size-5 text-good-fg" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 21l6-6 4 4 8-8M18 11h7v7" />
      </svg>
    </span>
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
