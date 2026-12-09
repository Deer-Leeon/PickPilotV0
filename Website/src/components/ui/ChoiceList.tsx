"use client";

import type { KeyboardEvent } from "react";
import Link from "next/link";
import { CheckIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";

export interface ChoiceOption {
  value: string;
  label: string;
  /** A second, quieter line, e.g. "6 games". */
  detail?: string;
}

interface ChoiceListProps {
  options: readonly ChoiceOption[];
  /** The option in use: marked, and `data-autofocus` so it takes focus when the list opens. */
  value: string | null;
  onChoose: (value: string) => void;
  /** A link above the options, e.g. to the game's matchup. */
  lead?: { label: string; href: string };
  onLead: () => void;
  /** Rows at least 48px tall, for a phone sheet. */
  roomy?: boolean;
}

/** `ChoiceMenu`'s options, in its popover or its phone sheet. Up and down arrows move through them. */
export function ChoiceList({ options, value, onChoose, lead, onLead, roomy = false }: ChoiceListProps) {
  return (
    <div onKeyDown={moveFocus} className={cn("flex flex-col gap-0.5", roomy && "p-2")}>
      {lead ? (
        <Link
          href={lead.href}
          onClick={onLead}
          className={cn(
            "mb-1 rounded-md bg-accent-soft px-3 text-label font-semibold text-accent-fg hover:brightness-110 active:brightness-110",
            roomy ? "flex min-h-12 items-center" : "py-2",
          )}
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
            onClick={() => onChoose(option.value)}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-left outline-none focus-visible:bg-active",
              roomy && "min-h-12",
              selected ? "bg-active text-fg" : "text-fg-soft hover:bg-active hover:text-fg active:bg-active",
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
