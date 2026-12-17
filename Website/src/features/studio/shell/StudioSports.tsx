import { sportLogoUrl } from "@/components/media/imageUrls";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";

/**
 * The sports on the bar, in the same order as the reference row.
 * Only the NBA is a league. The others are shown so the row is already there,
 * and nothing here is a link. The pictures are the leagues' own logos.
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

/** The mark and the short name, shared by the current chip and the inert buttons. */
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

const sportClass = "inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-1.5 text-caption font-medium";

/** The sports beside the wordmark. Each one is its own button. Only the NBA is a league, so the others do not open a page. */
export function StudioSports({ activeId, className }: { activeId: string; className?: string }) {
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
