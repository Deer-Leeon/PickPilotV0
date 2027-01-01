"use client";

import { useRef, useState, type ReactNode } from "react";
import { useSheetSide } from "@/hooks/useSheetSide";
import { cn } from "@/lib/cn";
import { ChevronDownIcon } from "@/components/shell/icons";
import type { BottomSheetSize } from "./BottomSheet";
import { LazySheet } from "./LazySheet";

interface SheetPickerProps {
  /** What is chosen now, drawn to the left of the button. Left off when the page already names the choice. */
  summary?: ReactNode;
  actionLabel: string;
  /** The button names the current choice and carries a chevron, like a menu. */
  caret?: boolean;
  /** The sheet's heading. */
  title: string;
  disabled?: boolean;
  /** The side the sheet comes from on a wide screen. On a phone it rises from the bottom. */
  wide?: "left" | "right";
  className?: string;
  /** The grab-handle sheet's height on a phone in Studio. */
  size?: BottomSheetSize;
  /** Stays under the title while the phone sheet's body scrolls. A side sheet ignores it. */
  banner?: ReactNode;
  /** Extra classes for the sheet itself, so a banner and the body can share one scope. */
  sheetClassName?: string;
  /** The choices, given a way to close the sheet once one is made. */
  children: (close: () => void) => ReactNode;
}

/**
 * One row naming the current choice, with a button that opens every choice
 * as a sheet. For a list that would otherwise squeeze or bury the page on a
 * narrow screen. Focus returns to the button when the sheet closes.
 */
export function SheetPicker({ summary, actionLabel, caret = false, title, disabled = false, wide = "left", className, size, banner, sheetClassName, children }: SheetPickerProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const side = useSheetSide(wide);
  return (
    <div className={cn("flex items-center gap-3", className)}>
      {summary ? <div className="flex min-w-0 flex-1 items-center gap-3">{summary}</div> : null}
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="tap-target max-sm:min-h-11 shrink-0 rounded-lg bg-raised px-3 py-1.5 text-label font-semibold whitespace-nowrap text-fg transition-colors hover:bg-active disabled:opacity-50"
      >
        {caret ? (
          <span className="flex items-center gap-1.5">
            {actionLabel}
            <ChevronDownIcon className="size-3.5 shrink-0 text-fg-subtle" />
          </span>
        ) : (
          actionLabel
        )}
      </button>
      <LazySheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        side={side}
        size={size}
        banner={banner}
        className={sheetClassName}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        {children(() => setOpen(false))}
      </LazySheet>
    </div>
  );
}
