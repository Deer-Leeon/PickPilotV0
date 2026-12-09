"use client";

import type { ReactNode } from "react";
import { ChevronDownIcon } from "@/components/shell/icons";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import { AnchoredPopover, useAnchoredPopover } from "./AnchoredPopover";
import { ChoiceList, type ChoiceOption } from "./ChoiceList";
import { LazySheet } from "./LazySheet";
import { usePhoneLook } from "./phoneLook";

interface ChoiceMenuProps {
  /** Names the list for screen readers, e.g. "Choose a date". It titles the phone sheet. */
  label: string;
  options: readonly ChoiceOption[];
  /** The option in use. It is marked and gets focus when the menu opens. */
  value: string | null;
  onSelect: (value: string) => void;
  /** A link shown above the options, e.g. to the game's matchup. */
  lead?: { label: string; href: string };
  /** What the trigger shows: the current choice. */
  children: ReactNode;
  /** The trigger's name for screen readers, when what it shows has no words of its own (an icon). */
  triggerLabel?: string;
  className?: string;
}

/**
 * A button showing the current choice that opens a short list to pick from.
 * Arrow keys move through the list, Escape closes it and returns focus to the
 * button. The popover code loads on the first hover, focus or press. On a
 * phone inside a design with the grab-handle look (Studio), the list opens
 * as a bottom sheet instead.
 */
export function ChoiceMenu({ label, options, value, onSelect, lead, children, triggerLabel, className }: ChoiceMenuProps) {
  const { anchor, id, armed, arm, open, setOpen } = useAnchoredPopover();
  const wide = useMediaQuery(MEDIA.sm);
  const asSheet = usePhoneLook() === "studio" && !wide;
  const choose = (next: string) => {
    setOpen(false);
    if (next !== value) onSelect(next);
  };
  const list = (roomy: boolean) => (
    <ChoiceList options={options} value={value} onChoose={choose} lead={lead} onLead={() => setOpen(false)} roomy={roomy} />
  );

  return (
    <>
      <button
        ref={anchor}
        type="button"
        aria-haspopup="dialog"
        aria-label={triggerLabel}
        aria-expanded={open}
        aria-controls={open && !asSheet ? id : undefined}
        onFocus={arm}
        onPointerEnter={arm}
        onPointerDown={arm}
        onClick={() => {
          arm();
          setOpen((was) => !was);
        }}
        className={cn(
          "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors",
          open ? "bg-raised text-fg" : "hover:bg-raised active:bg-raised",
          className,
        )}
      >
        {children}
        <ChevronDownIcon className="size-3.5 shrink-0 text-fg-subtle" />
      </button>
      {asSheet ? (
        <LazySheet
          open={open}
          onOpenChange={setOpen}
          title={label}
          side="bottom"
          initialFocus="[data-autofocus]"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            anchor.current?.focus();
          }}
        >
          {list(true)}
        </LazySheet>
      ) : (
        <AnchoredPopover
          anchor={anchor}
          id={id}
          armed={armed}
          open={open}
          onOpenChange={setOpen}
          side="bottom"
          align="start"
          takeFocus
          label={label}
          className="max-h-80 min-w-56 overflow-y-auto p-1.5"
        >
          {list(false)}
        </AnchoredPopover>
      )}
    </>
  );
}
