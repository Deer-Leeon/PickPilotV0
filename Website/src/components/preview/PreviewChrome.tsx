"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { isPreview, isPreviewGamesPath, previewStyle, type PreviewStyle } from "@/lib/preview";
import { routes } from "@/lib/routes";

const STYLES: { id: PreviewStyle; label: string; href: (league: string) => string }[] = [
  { id: "classic", label: "Classic", href: (league) => routes.games(league) },
  { id: "broadcast", label: "Broadcast", href: (league) => routes.broadcast(league) },
  { id: "studio", label: "Studio", href: (league) => routes.studioGames(league) },
];

/** The wordmark. In the sample it is only the name, and it returns to this style's Games page. */
export function PreviewWordmark({ href, className }: { href: string; className?: string }) {
  if (!isPreview) return null;
  return (
    <Link href={href} className={cn("shrink-0 text-sm font-bold tracking-tight", className)}>
      PickPilot
    </Link>
  );
}

/** Classic, Broadcast, and Studio. Each one opens that style's Games page. */
export function PreviewStyleSwitch({ league, tone }: { league: string; tone: PreviewStyle }) {
  const pathname = usePathname();
  if (!isPreview) return null;
  const current = previewStyle(pathname);
  return (
    <div role="radiogroup" aria-label="Style" className="flex shrink-0 items-center gap-0.5">
      {STYLES.map((style) => {
        const selected = style.id === current;
        return (
          <Link
            key={style.id}
            href={style.href(league)}
            aria-current={selected ? "true" : undefined}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap",
              selected ? selectedClass(tone) : idleClass(tone),
            )}
          >
            {style.label}
          </Link>
        );
      })}
    </div>
  );
}

/**
 * On any page past Games, the page stays visible as shapes and nothing in it
 * can be clicked or read. The header sits above this.
 */
export function PreviewLock({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (!isPreview || isPreviewGamesPath(pathname)) return children;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div inert aria-hidden="true" className="flex min-h-0 flex-1 flex-col">
        {children}
      </div>
      <div className="fixed inset-x-0 bottom-0 top-14 z-40 flex items-center justify-center bg-black/10 backdrop-blur-[12px]">
        <p className="text-lg font-semibold tracking-[0.18em] text-white uppercase">Preview</p>
      </div>
    </div>
  );
}

function selectedClass(tone: PreviewStyle): string {
  return tone === "classic" ? "bg-fg text-canvas" : "bg-white text-black";
}

function idleClass(tone: PreviewStyle): string {
  if (tone === "classic") return "text-fg-muted hover:bg-white/5 hover:text-fg";
  return "text-warm-muted hover:bg-white/10 hover:text-white";
}
