"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { CheckIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";

export interface ChoiceOption {
  value: string;
  label: string;
  /** Drawn before the label, such as a pair of logos. */
  mark?: ReactNode;
  /** The right-hand side, e.g. "6 games" or the clubs playing that night. */
  detail?: ReactNode;
  /** The row's name when `detail` is not text, so the clubs are still read aloud. */
  name?: string;
  /** When set, the row is a link, so the choice works before the page's scripts attach. */
  href?: string;
  /** Which `ChoiceGroup` this option sits under. */
  group?: string;
}

/** One option of a `ChoiceList`: a link when it has an address, otherwise a button. */
export function ChoiceRow({
  option,
  selected,
  focused,
  roomy,
  onChoose,
  onHighlight,
}: {
  option: ChoiceOption;
  selected: boolean;
  /** Takes focus when the list opens. */
  focused: boolean;
  roomy: boolean;
  onChoose: (value: string) => void;
  onHighlight?: (value: string | null) => void;
}) {
  const highlight = onHighlight ? () => onHighlight(option.value) : undefined;
  const shared = {
    "aria-label": option.name,
    "aria-current": selected ? ("true" as const) : undefined,
    "data-choice": option.value,
    "data-night": onHighlight ? "" : undefined,
    "data-autofocus": focused ? "" : undefined,
    onPointerEnter: highlight,
    onFocus: highlight,
    className: cn(
      "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left outline-none focus-visible:bg-active",
      roomy ? "min-h-12" : "",
      selected ? "bg-active text-fg" : "text-fg-soft hover:bg-active hover:text-fg active:bg-active",
    ),
    children: (
      <>
        {option.mark ? (
          <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
            {option.mark}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-1 items-baseline justify-between gap-4">
          <span className={cn("min-w-0 text-body", selected ? "font-semibold" : "font-medium")}>{option.label}</span>
          {option.detail ? <span className="shrink-0 text-label text-fg-muted tabular-nums">{option.detail}</span> : null}
        </span>
        {selected ? <CheckIcon className="size-3.5 shrink-0 text-menu-check" /> : null}
      </>
    ),
  };
  if (option.href) {
    return (
      <Link
        href={option.href}
        {...shared}
        onClick={(event) => {
          const popover = event.currentTarget.closest("[popover]");
          if (popover instanceof HTMLElement && popover.matches(":popover-open")) popover.hidePopover();
          openPlayerClick(event, () => onChoose(option.value));
        }}
      />
    );
  }
  return <button type="button" {...shared} onClick={() => onChoose(option.value)} />;
}
