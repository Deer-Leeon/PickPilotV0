"use client";

import { cn } from "@/lib/cn";
import { teamLogoUrl } from "./imageUrls";
import { useImageStatus } from "./useImageStatus";

interface TeamLogoProps {
  team: { abbr: string; logoKey: string | null };
  /** Tailwind size classes, e.g. "size-9". On a bare mark this is the image's size. */
  className?: string;
  /**
   * The logo alone, with no tile. The caller names it. A missing image is the
   * abbreviation in caption type, not squeezed into the image's box.
   */
  bare?: boolean;
}

/** A team's logo in a rounded tile. Falls back to the abbreviation. */
export function TeamLogo({ team, className, bare = false }: TeamLogoProps) {
  const src = teamLogoUrl(team.logoKey);
  const { ref, failed, onError } = useImageStatus(src);
  const image = src && !failed;

  if (bare) {
    if (!image) return <span className={cn("text-caption leading-none text-fg-muted", className)}>{team.abbr}</span>;
    return (
      <span aria-hidden className={cn("block shrink-0", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote SVG logos; next/image adds nothing for them */}
        <img ref={ref} src={src} alt="" loading="lazy" onError={onError} className="size-full object-contain" />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "flex aspect-square size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border-strong bg-raised p-1 shadow-sm",
        className,
      )}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote SVG logos; next/image adds nothing for them
        <img ref={ref} src={src} alt={team.abbr} loading="lazy" onError={onError} className="size-full object-contain" />
      ) : (
        <span className="font-mono text-caption font-bold text-fg-soft">{team.abbr}</span>
      )}
    </span>
  );
}
