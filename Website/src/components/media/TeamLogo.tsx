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
  /** The abbreviation follows the image. Without an image the tile already says it. */
  named?: boolean;
}

/** A team's logo in a rounded tile. Falls back to the abbreviation. */
export function TeamLogo({ team, className, bare = false, named = false }: TeamLogoProps) {
  const src = teamLogoUrl(team.logoKey);
  if (!src) return <TeamLogoFallback team={team} className={className} bare={bare} />;
  return <TeamLogoImage team={team} className={className} bare={bare} named={named} src={src} />;
}

/** The abbreviation tile, used while league pictures stay off and when a logo fails. */
function TeamLogoFallback({ team, className, bare }: { team: TeamLogoProps["team"]; className?: string; bare: boolean }) {
  if (bare) return <span className={cn("text-caption leading-none text-fg-muted", className)}>{team.abbr}</span>;
  return (
    <span
      data-team-logo="fallback"
      className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-raised px-0.5 shadow-sm", className)}
    >
      <span className="font-mono text-caption font-bold whitespace-nowrap text-fg-soft">{team.abbr}</span>
    </span>
  );
}

function TeamLogoImage({
  team,
  className,
  bare,
  named,
  src,
}: {
  team: TeamLogoProps["team"];
  className?: string;
  bare: boolean;
  named: boolean;
  src: string;
}) {
  const { ref, failed, onError } = useImageStatus(src);
  if (failed) return <TeamLogoFallback team={team} className={className} bare={bare} />;

  if (bare) {
    return (
      <span aria-hidden className={cn("block shrink-0", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote SVG logos; next/image adds nothing for them */}
        <img ref={ref} src={src} alt="" loading="lazy" onError={onError} className="size-full object-contain" />
      </span>
    );
  }

  const tile = (
    <span
      data-team-logo="image"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-raised shadow-sm aspect-square overflow-hidden p-1",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- remote SVG logos; next/image adds nothing for them */}
      <img ref={ref} src={src} alt={team.abbr} loading="lazy" onError={onError} className="size-full object-contain" />
    </span>
  );
  return named ? (
    <>
      {tile}
      {team.abbr}
    </>
  ) : (
    tile
  );
}
