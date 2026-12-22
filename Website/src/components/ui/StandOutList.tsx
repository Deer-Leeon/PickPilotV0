"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { locateStandOut } from "@/lib/flash";
import type { StandOut, StandOutTone } from "@/lib/research/standOuts/standOut";
import { EmptyState } from "./EmptyState";
import { ShowMoreButton } from "./ShowMoreButton";
import { type StandOutRowState } from "./standOutRows";
import { useStandOutRows } from "./useStandOutRows";

/** What the list calls its two groups, what each says when empty, and what the whole list says when nothing stands out. */
export interface StandOutWords {
  good: { label: string; empty: string };
  bad: { label: string; empty: string };
  none: string;
}

const DEFAULT_WORDS: StandOutWords = {
  good: { label: "Positives", empty: "No positives stand out here." },
  bad: { label: "Concerns", empty: "No concerns stand out here." },
  none: "Nothing on this page is far enough from average to call a positive or a concern.",
};

/** Rows each group shows before "Show more". */
const DEFAULT_VISIBLE = 3;

const TONES: readonly StandOutTone[] = ["good", "bad"];

/** The figure carries the tone. The group label does too, so a row without a figure still reads. */
const TONE_MARK: Record<StandOutTone, string> = {
  good: "bg-good/15 text-good-fg",
  bad: "bg-bad/15 text-bad-fg",
};

/** An arrow that points up for good and down for bad, used where a finding has no figure. */
function ToneArrow({ tone, className }: { tone: StandOutTone; className?: string }) {
  return (
    <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={tone === "good" ? "M6 10V2M2.5 5.5 6 2l3.5 3.5" : "M6 2v8M2.5 6.5 6 10l3.5-3.5"} />
    </svg>
  );
}

function StandOutRow({ item, fade, dense }: { item: StandOut; fade: boolean; dense: boolean }) {
  return (
    <div className={cn(fade && "animate-stand-out-in motion-reduce:animate-none")}>
      <div className="flex items-stretch rounded-xl bg-raised transition hover:bg-active">
        <button
          type="button"
          onClick={() => locateStandOut(item.targets, item.tone)}
          className={cn("flex min-w-0 flex-1 items-center text-left", dense ? "min-h-11 gap-2 px-2 py-1.5" : "gap-3 p-2.5")}
        >
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-lg font-mono font-bold",
              dense ? "h-8 w-12 text-label" : "h-10 w-14 text-body",
              TONE_MARK[item.tone],
            )}
          >
            {item.figure ?? <ToneArrow tone={item.tone} className="size-3.5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block wrap-break-word text-label font-semibold text-fg">{item.subject}</span>
            <span className={cn("block text-label leading-snug text-fg-muted", dense ? "mt-0" : "mt-0.5")}>{item.text}</span>
          </span>
        </button>
        {/* The row itself shows the spot on this page. The arrow is the way to go and research it. */}
        {item.href ? (
          <Link href={item.href} aria-label={`Research ${item.subject}`} className="tap-target flex shrink-0 items-center pr-3 text-fg-subtle transition hover:text-fg">
            <span aria-hidden="true">→</span>
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** The rows on screen. A finding that has dropped is already gone, so the rest do not close up around it. */
function shownRows(rows: readonly StandOutRowState[], open: boolean, visible: number): StandOutRowState[] {
  const alive = rows.filter((row) => row.motion !== "leave");
  return open ? alive : alive.slice(0, visible);
}

interface StandOutListProps {
  /** Finished stand-outs, strongest first. The list only groups and draws them. */
  items: readonly StandOut[];
  /** Group names and empty texts. Defaults to "Positives" and "Concerns". */
  words?: StandOutWords;
  /** Rows shown per group before "Show more". */
  visible?: number;
  /** Tighter rows, so Matchup's overview and the findings share the side card. */
  dense?: boolean;
  className?: string;
}

/**
 * What stands out on a page, in two groups: positives, then concerns, a few
 * of each with the rest under "Show more". Selecting one lights it up on the
 * page. Changing a filter leaves the rows that are still there and fades in
 * a new one. "Show more" stays as it was.
 */
export function StandOutList({ items, words = DEFAULT_WORDS, visible = DEFAULT_VISIBLE, dense = false, className }: StandOutListProps) {
  const rows = useStandOutRows(items);
  const [open, setOpen] = useState<Record<StandOutTone, boolean>>({ good: false, bad: false });
  const id = useId();
  if (!rows.some((row) => row.motion !== "leave")) {
    return <EmptyState className={cn("flex-1", dense && "py-6", className)} title="Nothing stands out here" description={words.none} />;
  }

  return (
    <div className={cn(dense ? "space-y-3 px-3 pb-3" : "space-y-5 p-4", className)}>
      {TONES.map((tone) => {
        const { label, empty } = words[tone];
        const group = rows.filter((row) => row.item.tone === tone);
        const alive = group.filter((row) => row.motion !== "leave").length;
        const shown = shownRows(group, open[tone], visible);
        const folded = Math.max(0, alive - visible);
        const listId = `${id}-${tone}`;
        return (
          <section key={tone} aria-label={label}>
            <h3 className={cn("flex items-center gap-2 text-caption", dense ? "mb-1.5" : "mb-2.5")}>
              <span className={cn("flex items-center gap-1 rounded-full py-1 pl-1.5 pr-2 font-bold", TONE_MARK[tone])}>
                <ToneArrow tone={tone} className="size-2.5" />
                {label}
              </span>
              <span className="font-mono text-fg-subtle">{alive}</span>
            </h3>
            {shown.length === 0 ? (
              <p className="text-label text-fg-subtle">{empty}</p>
            ) : (
              <ul id={listId} className={dense ? "space-y-1.5" : "space-y-2"}>
                {shown.map((row) => (
                  <li key={row.item.id}>
                    <StandOutRow item={row.item} fade={row.motion === "enter" || row.motion === "arrive"} dense={dense} />
                  </li>
                ))}
              </ul>
            )}
            {folded > 0 ? (
              <ShowMoreButton
                open={open[tone]}
                folded={folded}
                controls={listId}
                onToggle={() => setOpen((current) => ({ ...current, [tone]: !current[tone] }))}
                className={dense ? "mt-1" : "mt-2"}
              />
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
