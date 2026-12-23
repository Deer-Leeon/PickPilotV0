"use client";

import { PERFORMER_FEATURED, type BoardRow } from "@/lib/research/broadcast/playerBoard";
import { cn } from "@/lib/cn";
import { sectionTitle } from "../shared/styles";
import { PerformerFaces } from "./PerformerFaces";
import { PerformerRows } from "./PerformerRows";

/**
 * The side card's resting list. The best few are the faces and the list under
 * them. Everyone the ranking still has is the next list. Another list is
 * another slice of this same ranking, drawn with `PerformerRows`.
 */
export function PerformerRail({
  rows,
  onOpen,
  hrefFor,
  onWarm,
}: {
  rows: readonly BoardRow[];
  onOpen: (id: string) => void;
  hrefFor: (id: string) => string;
  onWarm?: (id: string) => void;
}) {
  const featured = rows.slice(0, PERFORMER_FEATURED);
  const following = rows.slice(PERFORMER_FEATURED);
  return (
    <div className="flex min-h-0 flex-1 flex-col pb-4">
      <h2 className={cn(sectionTitle, "px-4 pt-4 pb-1")}>Top performers</h2>
      <p className="px-4 pb-1 text-label text-fg-muted">Best hit rate over the last 10</p>
      {featured.length === 0 ? (
        <p className="px-4 text-body text-fg-muted">No one has five games on a line.</p>
      ) : (
        <>
          <PerformerFaces rows={featured} onOpen={onOpen} hrefFor={hrefFor} onWarm={onWarm} />
          <PerformerRows rows={featured} onOpen={onOpen} hrefFor={hrefFor} onWarm={onWarm} />
          {following.length > 0 ? (
            <section className="mt-3" aria-label="Next best">
              <h3 className="px-4 pb-1 text-label font-semibold text-fg-muted">Next best</h3>
              <PerformerRows rows={following} onOpen={onOpen} hrefFor={hrefFor} onWarm={onWarm} />
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
