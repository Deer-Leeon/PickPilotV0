"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { HeaderPillGroup, headerPillClass } from "@/components/shell/HeaderChoiceGroup";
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
export function PreviewStyleSwitch() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const current = previewStyle(pathname);
  return (
    <HeaderPillGroup label="Styles">
      {STYLES.map((style) => (
        <Link
          key={style.id}
          href={styleSwitchHref(style.id, pathname, search)}
          aria-current={style.id === current ? "true" : undefined}
          className={cn("font-semibold whitespace-nowrap", headerPillClass(style.id === current))}
        >
          {style.label}
        </Link>
      ))}
    </HeaderPillGroup>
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
