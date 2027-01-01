"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import { playerHeadshotUrl } from "./imageUrls";
import { useImageStatus } from "./useImageStatus";

interface PlayerAvatarProps {
  name: string;
  headshotKey: string | null;
  /** Tailwind size classes, e.g. "size-12". */
  className?: string;
  style?: CSSProperties;
}

/** A player's headshot in a circle. Falls back to initials. */
export function PlayerAvatar({ name, headshotKey, className, style }: PlayerAvatarProps) {
  const src = playerHeadshotUrl(headshotKey);
  if (!src) return <PlayerInitials name={name} className={className} style={style} />;
  return <PlayerHeadshot name={name} className={className} style={style} src={src} />;
}

function avatarClass(className?: string) {
  return cn(
    "relative flex aspect-square size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-strong bg-raised",
    className,
  );
}

function PlayerInitials({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) {
  return (
    <span className={avatarClass(className)} style={style}>
      <span aria-hidden="true" className="font-mono text-caption font-semibold text-fg-muted">
        {initials(name)}
      </span>
    </span>
  );
}

function PlayerHeadshot({
  name,
  className,
  style,
  src,
}: {
  name: string;
  className?: string;
  style?: CSSProperties;
  src: string;
}) {
  const { ref, failed, onError } = useImageStatus(src);
  if (failed) return <PlayerInitials name={name} className={className} style={style} />;
  return (
    <span className={avatarClass(className)} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote headshots from a host we do not control or optimise */}
      <img ref={ref} src={src} alt="" loading="lazy" onError={onError} className="size-full scale-110 object-cover object-top" />
    </span>
  );
}
