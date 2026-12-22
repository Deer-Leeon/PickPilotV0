"use client";

import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { CheckIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";

export interface ChoiceOption {
  value: string;
  label: string;
  /** The right-hand side, e.g. "6 games" or the clubs playing that night. */
  detail?: ReactNode;
  /** The row's name when `detail` is not text, so the clubs are still read aloud. */
  name?: string;
  /** When set, the row is a link, so the choice works before the page's scripts attach. */
  href?: string;
  /** Which `ChoiceGroup` this option sits under. */
  group?: string;
}

/** A heading in a long menu. `phase` is named once, on the first group of that stretch. */
export interface ChoiceGroup {
  id: string;
  phase?: string;
  label: string;
  /** The jump at the top of the menu. */
  short: string;
}

interface ChoiceListProps {
  options: readonly ChoiceOption[];
  /** Headings for options that set `group`. The jumps at the top use `short`. */
  groups?: readonly ChoiceGroup[];
  /** The option in use: marked, and `data-autofocus` so it takes focus when the list opens. */
  value: string | null;
  /** When set, that option is the third row and takes focus. The date menu uses this for Tonight. */
  pin?: string | null;
  /** Re-align once the menu is actually open. A closed popover has no size to scroll. */
  open?: boolean;
  onChoose: (value: string) => void;
  /** A link above the options, e.g. to the game's matchup. */
  lead?: { label: string; href: string };
  onLead: () => void;
  /** Rows at least 48px tall, for a phone sheet. */
  roomy?: boolean;
  /** The heading at the top of the list, as the list scrolls. */
  onVisibleGroup?: (groupId: string) => void;
  /** The row under the pointer or the keyboard, or null once the list is left. */
  onHighlight?: (value: string | null) => void;
  /**
   * The jumps stay in the list. A phone sheet sets this false and draws them
   * above the scrolling body, so they never sit on a night.
   */
  showJumps?: boolean;
}

/** The jumps at the top of a long menu. `sticky` keeps them in a scrolling popover. */
export function ChoiceJumps({
  groups,
  options,
  value,
  roomy = false,
  sticky = false,
}: {
  groups: readonly ChoiceGroup[];
  options: readonly ChoiceOption[];
  value: string | null;
  roomy?: boolean;
  sticky?: boolean;
}) {
  return (
    <div data-date-jumps className={cn("flex shrink-0 flex-wrap gap-1 px-1.5 pt-1.5 pb-2", sticky && "sticky top-0 z-10", roomy ? "bg-panel" : "bg-raised")}>
      {groups.map((group) => {
        const current = value !== null && options.some((option) => option.group === group.id && option.value === value);
        return (
          <button
            key={group.id}
            type="button"
            onClick={() => scrollToGroup(group.id)}
            className={cn(
              "rounded-full px-2.5 font-semibold whitespace-nowrap outline-none focus-visible:bg-active",
              roomy ? "min-h-11 min-w-11 text-label" : "h-7 text-caption",
              current ? "bg-active text-fg" : "bg-tint text-fg-muted hover:bg-active hover:text-fg active:bg-active",
            )}
          >
            {group.short}
          </button>
        );
      })}
    </div>
  );
}

/** `ChoiceMenu`'s options, in its popover or its phone sheet. Up and down arrows move through them. */
export function ChoiceList({ options, groups, value, pin = null, open = true, onChoose, lead, onLead, roomy = false, showJumps = true, onVisibleGroup, onHighlight }: ChoiceListProps) {
  const byId = new Map(groups?.map((group) => [group.id, group]));
  const chunks = chunkOptions(options, byId);
  const jumps = showJumps && (groups?.length ?? 0) > 1 ? groups : undefined;
  const listRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const optionKey = options.map((option) => option.value).join("|");
  useLayoutEffect(() => {
    // Show the current choice, and keep whichever row lands at the top of the frame whole.
    const align = () => {
      const root = listRef.current;
      if (!root) return;
      const rows = [...root.querySelectorAll<HTMLElement>("[data-choice]")];
      const anchored = pin ? rows.find((row) => row.dataset.choice === pin) : undefined;
      const selected = root.querySelector<HTMLElement>("[data-autofocus]");
      const scroller = scrollFrame(anchored ?? selected ?? root);
      if (!scroller) return;
      if (endRef.current) endRef.current.style.height = "0px";
      scroller.scrollTop = 0;
      if (anchored) {
        const lead = rows[dateMenuLeadIndex(rows.indexOf(anchored))];
        if (lead) {
          const needed = lead.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
          const max = scroller.scrollHeight - scroller.clientHeight;
          // A tall phone sheet can run out of nights below the pin, so the third slot needs room to scroll.
          if (endRef.current && needed > max) endRef.current.style.height = `${Math.ceil(needed - max)}px`;
          scroller.scrollTop = needed;
        }
        revealTop(scroller);
        return;
      }
      if (!selected) return;
      const top = selected.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      const hidden = top + selected.offsetHeight - scroller.clientHeight;
      if (hidden > 0) scroller.scrollTop = hidden;
      revealTop(scroller);
    };
    if (!open) return;
    align();
    requestAnimationFrame(align);
  }, [optionKey, value, pin, open]);
  useEffect(() => {
    const root = listRef.current;
    if (!root || !onVisibleGroup) return;
    let scroller: HTMLElement | null = null;
    let frame = 0;
    let tries = 0;
    const report = () => {
      if (!scroller) return;
      const id = groupAtTop(scroller);
      if (id) onVisibleGroup(id);
    };
    const attach = () => {
      scroller = scrollingAncestor(root);
      if (!scroller && tries < 8) {
        tries += 1;
        frame = requestAnimationFrame(attach);
        return;
      }
      if (!scroller) return;
      report();
      scroller.addEventListener("scroll", report, { passive: true });
    };
    attach();
    return () => {
      cancelAnimationFrame(frame);
      scroller?.removeEventListener("scroll", report);
    };
  }, [onVisibleGroup]);
  return (
    <div
      ref={listRef}
      className={cn(roomy && "p-2")}
      onPointerLeave={
        onHighlight
          ? (event) => {
              const next = event.relatedTarget;
              if (next instanceof Element && next.closest("[data-slate-preview]")) return;
              onHighlight(null);
            }
          : undefined
      }
      onBlur={
        onHighlight
          ? (event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onHighlight(null);
            }
          : undefined
      }
    >
      {jumps ? <ChoiceJumps groups={jumps} options={options} value={value} roomy={roomy} sticky /> : null}
      <div onKeyDown={moveFocus} className="flex flex-col gap-0.5">
        {lead ? (
          <Link
            href={lead.href}
            onClick={onLead}
            className={cn(
              "mb-1 flex items-center justify-between gap-3 rounded-md px-3 text-label font-semibold text-accent-fg hover:bg-active active:bg-active",
              roomy ? "min-h-12" : "py-2",
            )}
          >
            <span>{lead.label}</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : null}
        {chunks.map((chunk, index) => {
          const phase = chunk.group?.phase;
          const previous = chunks[index - 1]?.group?.phase;
          const showPhase = Boolean(phase && phase !== previous && phase !== chunk.group?.label);
          return (
            <div key={chunk.group?.id ?? chunk.options[0]?.value}>
              {chunk.group ? (
                <div id={`date-group-${chunk.group.id}`} className="px-3 pt-3 pb-1">
                  {showPhase ? <p className="text-caption font-semibold text-fg-muted">{phase}</p> : null}
                  <p className="text-label font-semibold text-fg">{chunk.group.label}</p>
                </div>
              ) : null}
              {chunk.options.map((option) => {
                const selected = option.value === value;
                const focused = pin ? option.value === pin : selected;
                const row = (
                  <>
                    <span className="flex min-w-0 flex-1 items-baseline justify-between gap-4">
                      <span className={cn("min-w-0 text-body", selected ? "font-semibold" : "font-medium")}>{option.label}</span>
                      {option.detail ? <span className="shrink-0 text-label text-fg-muted tabular-nums">{option.detail}</span> : null}
                    </span>
                    {selected ? <CheckIcon className="size-3.5 shrink-0 text-menu-check" /> : null}
                  </>
                );
                const rowClass = cn(
                  "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left outline-none focus-visible:bg-active",
                  roomy ? "min-h-12" : "",
                  selected ? "bg-active text-fg" : "text-fg-soft hover:bg-active hover:text-fg active:bg-active",
                );
                if (option.href) {
                  return (
                    <Link
                      key={option.value}
                      href={option.href}
                      aria-label={option.name}
                      aria-current={selected ? "true" : undefined}
                      data-choice={option.value}
                      data-night={onHighlight ? "" : undefined}
                      data-autofocus={focused ? "" : undefined}
                      onPointerEnter={onHighlight ? () => onHighlight(option.value) : undefined}
                      onFocus={onHighlight ? () => onHighlight(option.value) : undefined}
                      onClick={(event) => {
                        const popover = event.currentTarget.closest("[popover]");
                        if (popover instanceof HTMLElement && popover.matches(":popover-open")) popover.hidePopover();
                        openPlayerClick(event, () => onChoose(option.value));
                      }}
                      className={rowClass}
                    >
                      {row}
                    </Link>
                  );
                }
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-label={option.name}
                    aria-current={selected ? "true" : undefined}
                    data-choice={option.value}
                    data-night={onHighlight ? "" : undefined}
                    data-autofocus={focused ? "" : undefined}
                    onPointerEnter={onHighlight ? () => onHighlight(option.value) : undefined}
                    onFocus={onHighlight ? () => onHighlight(option.value) : undefined}
                    onClick={() => onChoose(option.value)}
                    className={rowClass}
                  >
                    {row}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      {pin ? <div ref={endRef} aria-hidden="true" /> : null}
    </div>
  );
}

/**
 * Which row sits at the top so the pinned night is the third row.
 * Fewer than two rows before it leaves the list at the start.
 */
export function dateMenuLeadIndex(anchorIndex: number, slot = 3): number {
  if (anchorIndex < 0) return 0;
  return Math.max(0, anchorIndex - (slot - 1));
}

/** The menu's own scroller, whether or not the list currently overflows it. */
function scrollFrame(start: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = start.parentElement;
  while (node) {
    const overflow = getComputedStyle(node).overflowY;
    if (overflow === "auto" || overflow === "scroll") return node;
    node = node.parentElement;
  }
  return null;
}

/** The nearest ancestor that actually scrolls, if the list is taller than its frame. */
function scrollingAncestor(start: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = start.parentElement;
  while (node) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) return node;
    node = node.parentElement;
  }
  return null;
}

/** The heading closest to the top of the list, so the jumps can follow what is on screen. */
function groupAtTop(scroller: HTMLElement): string | null {
  const edge = scroller.getBoundingClientRect().top + 8;
  let current: string | null = null;
  for (const heading of scroller.querySelectorAll<HTMLElement>("[id^='date-group-']")) {
    if (heading.getBoundingClientRect().top <= edge) current = heading.id.slice("date-group-".length);
    else if (!current) return heading.id.slice("date-group-".length);
    else break;
  }
  return current;
}

/** Pulls a half-shown top row fully into the frame. */
function revealTop(scroller: HTMLElement) {
  const edge = scroller.getBoundingClientRect().top;
  for (const row of scroller.querySelectorAll<HTMLElement>("button, [id^='date-group-']")) {
    const rect = row.getBoundingClientRect();
    if (rect.bottom <= edge + 0.5) continue;
    const hidden = edge - rect.top;
    if (hidden > 0.5) scroller.scrollTop -= hidden;
    break;
  }
}

/** Moves the group's heading to the top of the menu's own scroller, fully in view. */
export function scrollToGroup(id: string) {
  const heading = document.getElementById(`date-group-${id}`);
  if (!heading) return;
  const node = scrollingAncestor(heading);
  if (!node) return;
  const top = heading.getBoundingClientRect().top - node.getBoundingClientRect().top + node.scrollTop;
  node.scrollTo({ top: Math.max(0, Math.ceil(top)) });
}

function chunkOptions(options: readonly ChoiceOption[], groups: ReadonlyMap<string, ChoiceGroup>): { group?: ChoiceGroup; options: ChoiceOption[] }[] {
  const chunks: { group?: ChoiceGroup; options: ChoiceOption[] }[] = [];
  for (const option of options) {
    const group = option.group ? groups.get(option.group) : undefined;
    const last = chunks.at(-1);
    if (last && last.group?.id === group?.id) last.options.push(option);
    else chunks.push({ group, options: [option] });
  }
  return chunks;
}

/** Up and down move between the links and buttons in the list. */
function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>("a, button")];
  const index = items.indexOf(document.activeElement as HTMLElement);
  const step = event.key === "ArrowDown" ? 1 : -1;
  items[(index + step + items.length) % items.length]?.focus();
  event.preventDefault();
}
