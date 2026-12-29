"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { sportLogoUrl } from "@/components/media/imageUrls";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import { switchLeagueHref } from "@/lib/routes";
import { useStampStudio } from "../studioParams";

/**
 * The sports on the bar, in the same order as the reference row.
 * A sport whose id is a league opens that league. The others are shown so the
 * row is already there, and they do not open a page. The pictures are the
 * leagues' own logos.
 */
const SPORTS: readonly { id: string; name: string }[] = [
  { id: "nfl", name: "NFL" },
  { id: "nba", name: "NBA" },
  { id: "nhl", name: "NHL" },
  { id: "cbb", name: "CBB" },
  { id: "soccer", name: "Soccer" },
  { id: "cfb", name: "CFB" },
  { id: "mlb", name: "MLB" },
  { id: "wnba", name: "WNBA" },
];

/** The mark and the short name, shared by the current chip, a league link and the inert buttons. */
function SportFace({ id, name }: { id: string; name: string }) {
  const src = sportLogoUrl(id);
  return (
    <>
      {src ? (
        <span className="flex size-4 shrink-0 items-center justify-center">
          {/* Local files, including SVG. next/image does not help them. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="max-h-full max-w-full object-contain" />
        </span>
      ) : null}
      {name}
    </>
  );
}

const sportClass = "tap-target inline-flex h-7 max-sm:h-11 max-sm:min-w-11 max-sm:justify-center shrink-0 items-center gap-1 rounded-full px-1.5 text-caption font-medium";

/** The sports beside the wordmark. NBA and CBB open that league. The other chips stay on the bar and do not open a page. */
export function StudioSports({
  activeId,
  leagueIds,
  className,
}: {
  activeId: string;
  leagueIds: readonly string[];
  className?: string;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const stamp = useStampStudio();
  const leagues = new Set(leagueIds);
  return (
    <SideScroller className={cn("min-w-0", className)}>
      <div role="group" aria-label="Sports" className="flex w-max items-center gap-1">
        {SPORTS.map((sport) => {
          const on = sport.id === activeId;
          if (on) {
            return (
              <span key={sport.id} aria-current="page" className={cn(sportClass, "bg-selected text-selected-fg")}>
                <SportFace id={sport.id} name={sport.name} />
              </span>
            );
          }
          if (leagues.has(sport.id)) {
            return (
              <Link
                key={sport.id}
                href={stamp(switchLeagueHref(pathname, search, sport.id))}
                className={cn(sportClass, "bg-raised text-fg-soft hover:bg-selected hover:text-selected-fg active:bg-selected")}
              >
                <SportFace id={sport.id} name={sport.name} />
              </Link>
            );
          }
          return (
            <button
              key={sport.id}
              type="button"
              aria-disabled="true"
              tabIndex={-1}
              onClick={(event) => event.preventDefault()}
              className={cn(sportClass, "cursor-default bg-raised text-fg-soft")}
            >
              <SportFace id={sport.id} name={sport.name} />
              <span className="sr-only">, not available yet</span>
            </button>
          );
        })}
      </div>
    </SideScroller>
  );
}

/** The sports row before the URL is read, so the bar does not move when the links arrive. */
export function StudioSportsFallback({ activeId, className }: { activeId: string; className?: string }) {
  return (
    <SideScroller className={cn("min-w-0", className)}>
      <div role="group" aria-label="Sports" className="flex w-max items-center gap-1">
        {SPORTS.map((sport) => {
          const on = sport.id === activeId;
          return (
            <span key={sport.id} className={cn(sportClass, on ? "bg-selected text-selected-fg" : "bg-raised text-fg-soft")}>
              <SportFace id={sport.id} name={sport.name} />
            </span>
          );
        })}
      </div>
    </SideScroller>
  );
}
