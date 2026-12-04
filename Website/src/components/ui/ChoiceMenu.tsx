"use client";

import type { KeyboardEvent, ReactNode } from "react";
import Link from "next/link";
import { CheckIcon, ChevronDownIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";
import { AnchoredPopover, useAnchoredPopover } from "./AnchoredPopover";

export interface ChoiceOption {
  value: string;
  label: string;
  /** A second, quieter line, e.g. "6 games". */
  detail?: string;
}

interface ChoiceMenuProps {
  /** Names the list for screen readers, e.g. "Choose a date". */
  label: string;
  options: readonly ChoiceOption[];
  /** The option in use. It is marked and gets focus when the menu opens. */
  value: string | null;
  onSelect: (value: string) => void;
  /** A link shown above the options, e.g. to the game's matchup. */
  lead?: { label: string; href: string };
  /** What the trigger shows: the current choice. */
  children: ReactNode;
  className?: string;
}

/**
 * A button showing the current choice that opens a short list to pick from.
 * Arrow keys move through the list, Escape closes it and returns focus to the
 * button. The popover code loads on the first hover, focus or press.
 */
export function ChoiceMenu({ label, options, value, onSelect, lead, children, className }: ChoiceMenuProps) {
  const { anchor, id, armed, arm, open, setOpen } = useAnchoredPopover();
  const choose = (next: string) => {
    setOpen(false);
    if (next !== value) onSelect(next);
  };

  return (
    <>
      <button
        ref={anchor}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onFocus={arm}
        onPointerEnter={arm}
        onPointerDown={arm}
        onClick={() => {
          arm();
          setOpen((was) => !was);
        }}
        className={cn(
          "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors",
          open ? "bg-raised text-fg" : "hover:bg-raised",
          className,
        )}
      >
        {children}
        <ChevronDownIcon className="size-3.5 shrink-0 text-fg-subtle" />
      </button>
      <AnchoredPopover
        anchor={anchor}
        id={id}
        armed={armed}
        open={open}
        onOpenChange={setOpen}
        side="bottom" align="start" takeFocus label={label} className="max-h-80 min-w-56 overflow-y-auto p-1.5">
        <div onKeyDown={moveFocus} className="flex flex-col gap-0.5">
          {lead ? (
            <Link
              href={lead.href}
              onClick={() => setOpen(false)}
              className="mb-1 rounded-md bg-accent-soft px-3 py-2 text-label font-semibold text-accent-fg hover:brightness-110"
            >
              {lead.label} →
            </Link>
          ) : null}
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                aria-current={selected ? "true" : undefined}
                data-autofocus={selected ? "" : undefined}
                onClick={() => choose(option.value)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-left outline-none focus-visible:bg-active",
                  selected ? "bg-active text-fg" : "text-fg-soft hover:bg-active hover:text-fg",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-body", selected ? "font-semibold" : "font-medium")}>{option.label}</span>
                  {option.detail ? <span className="block text-label text-fg-muted">{option.detail}</span> : null}
                </span>
                {selected ? <CheckIcon className="size-3.5 shrink-0 text-menu-check" /> : null}
              </button>
            );
          })}
        </div>
      </AnchoredPopover>
    </>
  );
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
