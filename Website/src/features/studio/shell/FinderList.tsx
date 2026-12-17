import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import type { SearchHit } from "@/lib/search/catalog";

export interface LinkedHit extends SearchHit {
  href: string;
}

export interface FinderSection {
  heading: string | null;
  hits: readonly LinkedHit[];
}

function HitMark({ hit }: { hit: SearchHit }) {
  if (hit.kind === "team") return <TeamLogo team={{ abbr: hit.abbr, logoKey: hit.logoKey }} className="size-8" />;
  return <PlayerAvatar name={hit.name} headshotKey={hit.headshotKey} className="size-8" />;
}

function groupLabel(hits: readonly LinkedHit[], index: number, heading: string | null): string | null {
  const both = heading === null && hits.some((hit) => hit.kind === "team") && hits.some((hit) => hit.kind === "player");
  if (!both) return null;
  const hit = hits[index];
  if (!hit) return null;
  const first = hits.findIndex((item) => item.kind === hit.kind);
  if (first !== index) return null;
  return hit.kind === "team" ? "Teams" : "Players";
}

function optionIndex(sections: readonly FinderSection[], sectionIndex: number, local: number): number {
  return sections.slice(0, sectionIndex).reduce((sum, section) => sum + section.hits.length, 0) + local;
}

/** One list, with a heading in front of each group. Arrow keys walk every row. */
export function HitList({
  sections,
  active,
  setActive,
  onPick,
  listId,
}: {
  sections: readonly FinderSection[];
  active: number;
  setActive: (index: number) => void;
  onPick: (hit: LinkedHit) => void;
  listId: string;
}) {
  return (
    <ul id={listId} role="listbox" aria-label="Search results" className="flex flex-col gap-0.5 p-1.5">
      {sections.flatMap((section, sectionIndex) => [
        section.heading ? (
          <li key={`heading-${section.heading}`} role="presentation">
            <p className="px-2.5 pt-1.5 text-caption text-fg-muted">{section.heading}</p>
          </li>
        ) : null,
        ...section.hits.map((hit, local) => {
          const index = optionIndex(sections, sectionIndex, local);
          const label = groupLabel(section.hits, local, section.heading);
          return (
            <li key={`${section.heading ?? "matches"}:${hit.kind}:${hit.id}`} role="presentation">
              {label ? <p className="px-2.5 pt-1.5 pb-0.5 text-caption text-fg-muted">{label}</p> : null}
              <Link
                href={hit.href}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={() => onPick(hit)}
                className={cn("flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-1.5", index === active ? "bg-selected text-selected-fg" : "hover:bg-raised active:bg-tint")}
              >
                <HitMark hit={hit} />
                <span className="min-w-0">
                  <span className="block text-body font-medium wrap-break-word">{hit.name}</span>
                  {hit.detail ? <span className={cn("block text-caption", index === active ? "text-selected-fg" : "text-fg-muted")}>{hit.detail}</span> : null}
                </span>
              </Link>
            </li>
          );
        }),
      ])}
    </ul>
  );
}
