"use client";

import { useRef, type PointerEvent, type ReactNode, type ToggleEvent } from "react";
import { ChevronDownIcon } from "@/components/shell/icons";
import { useHydrated } from "@/hooks/useHydrated";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import { useAnchoredPopover } from "./AnchoredPopover";
import type { BottomSheetSize } from "./BottomSheet";
import { ChoiceJumps, ChoiceList, type ChoiceGroup, type ChoiceOption } from "./ChoiceList";
import { LazySheet } from "./LazySheet";
import { MenuAside } from "./MenuAside";
import { usePhoneLook } from "./phoneLook";

interface ChoiceMenuProps {
  /** Names the list for screen readers, e.g. "Choose a date". It titles the phone sheet. */
  label: string;
  options: readonly ChoiceOption[];
  /** Headings and jumps for a long list. Options name their group by id. */
  groups?: readonly ChoiceGroup[];
  /** The option in use. It is marked and gets focus when the menu opens. */
  value: string | null;
  /** When set, that option is the third row. The date menu uses this for Tonight. */
  pin?: string | null;
  onSelect: (value: string) => void;
  /** Choosing the current option again still calls `onSelect`. */
  again?: boolean;
  /** A link shown above the options, e.g. to the game's matchup. */
  lead?: { label: string; href: string };
  /** What the trigger shows: the current choice. */
  children: ReactNode;
  /** The trigger's name for screen readers, when what it shows has no words of its own (an icon). */
  triggerLabel?: string;
  /** The trigger fills its row and the choice may wrap onto another line. */
  wrap?: boolean;
  /** Which edge of the trigger the list lines up with. */
  align?: "start" | "center" | "end";
  /** Drawn above the list. The argument is true when the menu is the phone sheet. */
  jumpBar?: (roomy: boolean) => ReactNode;
  /** Replaces the night list, e.g. while a team search is typed. Choosing here does not close the menu; `close` does. */
  body?: (roomy: boolean, close: () => void) => ReactNode;
  /** Stays under the list while it scrolls, such as a Done button. */
  footer?: (roomy: boolean, close: () => void) => ReactNode;
  /** The heading at the top of the list, as the list scrolls. */
  onVisibleGroup?: (groupId: string) => void;
  /** The desktop row under the pointer or the keyboard. A phone sheet has no hover card. */
  onHighlight?: (value: string | null) => void;
  /** Drawn beside the desktop menu, outside its scroll, such as a night's games. */
  aside?: ReactNode;
  /** Fires when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Extra classes for the desktop list. */
  menuClassName?: string;
  /** The phone sheet's height. `tall` keeps a list the same size when its contents change. */
  sheetSize?: BottomSheetSize;
  /** Extra classes for the phone sheet, such as a fixed height. */
  sheetClassName?: string;
  className?: string;
  /** The trigger shows a chevron. A mark that is the whole button leaves it off. */
  caret?: boolean;
}

/**
 * A button showing the current choice that opens a short list to pick from.
 * Arrow keys move through the list, Escape closes it and returns focus to the
 * button. From 640px the list is the browser's own popover, so the button
 * opens it before the page's scripts attach. On a phone, once the page has
 * hydrated, the list opens as a bottom sheet instead.
 */
export function ChoiceMenu({ label, options, groups, value, pin = null, onSelect, again = false, lead, children, triggerLabel, wrap = false, align = "start", jumpBar, body, footer, onVisibleGroup, onHighlight, aside, onOpenChange, menuClassName, sheetSize, sheetClassName, className, caret = true }: ChoiceMenuProps) {
  const { anchor, id: rawId, arm, open, setOpen } = useAnchoredPopover();
  const menuId = `menu${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const anchorName = `--${menuId}`;
  const pressed = useRef(false);
  const hydrated = useHydrated();
  const wide = useMediaQuery(MEDIA.sm);
  const asSheet = usePhoneLook() === "studio" && !wide;
  // The server cannot see the width, so the first HTML always carries the popover. A phone swaps in the sheet after hydration.
  const native = !hydrated || !asSheet;
  const changeOpen = (next: boolean) => {
    if (next !== open) onOpenChange?.(next);
    setOpen(next);
  };
  const close = () => {
    const node = document.getElementById(menuId);
    // The browser's popover stays open until it is hidden. The phone sheet follows React state.
    if (node instanceof HTMLElement && node.matches(":popover-open")) {
      node.hidePopover();
      return;
    }
    changeOpen(false);
  };
  const choose = (next: string) => {
    close();
    if (again || next !== value) onSelect(next);
  };
  const jumps = groups && groups.length > 1 ? groups : undefined;
  const bar = (roomy: boolean) =>
    jumpBar ? jumpBar(roomy) : jumps ? <ChoiceJumps groups={jumps} options={options} value={value} roomy={roomy} /> : null;
  const hasBar = Boolean(jumpBar || jumps);
  const list = (roomy: boolean) =>
    body ? (
      body(roomy, close)
    ) : (
      <ChoiceList
        options={options}
        groups={groups}
        value={value}
        pin={pin}
        open={open}
        onChoose={choose}
        lead={lead}
        onLead={close}
        roomy={roomy}
        showJumps={false}
        onVisibleGroup={onVisibleGroup}
        onHighlight={roomy ? undefined : onHighlight}
      />
    );

  return (
    <>
      <button
        ref={anchor}
        type="button"
        popoverTarget={native ? menuId : undefined}
        aria-haspopup="dialog"
        aria-label={triggerLabel}
        aria-expanded={open}
        aria-controls={native || open ? menuId : undefined}
        style={native ? { anchorName } : undefined}
        onFocus={native ? undefined : arm}
        onPointerEnter={native ? undefined : arm}
        onPointerDown={
          native
            ? undefined
            : (event: PointerEvent<HTMLButtonElement>) => {
                arm();
                // Open on the press. A re-render while the sheet mounts can swallow the click that follows.
                if (event.button !== 0) return;
                pressed.current = true;
                changeOpen(!open);
              }
        }
        onClick={
          native
            ? undefined
            : () => {
                arm();
                if (pressed.current) {
                  pressed.current = false;
                  return;
                }
                changeOpen(!open);
              }
        }
        className={cn(
          "flex items-center transition-colors",
          wrap
            ? "w-full min-w-0 gap-4 whitespace-normal rounded-xl px-4 py-3.5 text-left sm:px-5 sm:py-4"
            : "shrink-0 gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5",
          open ? "bg-raised text-fg" : "hover:bg-raised active:bg-raised",
          className,
        )}
      >
        {children}
        {caret ? <ChevronDownIcon className={cn("size-3.5 shrink-0 text-fg-subtle", wrap && "mt-1.5 self-start")} /> : null}
      </button>
      {native ? (
        <div
          id={menuId}
          popover="auto"
          data-align={align}
          aria-label={label}
          style={{ positionAnchor: anchorName }}
          onToggle={(event: ToggleEvent<HTMLDivElement>) => {
            const next = event.newState === "open";
            setOpen(next);
            onOpenChange?.(next);
            if (!next) return;
            const root = event.currentTarget;
            (root.querySelector<HTMLElement>("[data-autofocus]") ?? root.querySelector<HTMLElement>("a, button"))?.focus({ preventScroll: true });
          }}
          className={cn(
            "menu-popover z-50 rounded-lg bg-raised text-left text-fg shadow-xl outline-none [&:popover-open]:animate-fade-in",
            "min-w-56",
            // A menu that sets its own cap must not also receive max-h-80. cn keeps both, and the first cap can win.
            menuClassName?.includes("max-h-") ? menuClassName : cn("max-h-80", menuClassName),
          )}
        >
          {/* Flex lives inside. A display on the popover itself beats the browser's hide and covers the page. */}
          <div className={cn("flex h-full min-h-0 flex-col", hasBar ? "max-h-[inherit] overflow-hidden" : "overflow-y-auto p-1.5")}>
            {hasBar ? (
              <>
                {bar(false)}
                <div className="min-h-0 flex-1 overflow-y-auto p-1.5">{list(false)}</div>
              </>
            ) : (
              list(false)
            )}
            {footer?.(false, close)}
          </div>
        </div>
      ) : (
        <LazySheet
          open={open}
          onOpenChange={changeOpen}
          title={label}
          side="bottom"
          size={sheetSize}
          className={sheetClassName}
          banner={hasBar ? bar(true) : undefined}
          footer={footer?.(true, close)}
          initialFocus="[data-autofocus]"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            anchor.current?.focus();
          }}
        >
          {list(true)}
        </LazySheet>
      )}
      {native && open && aside ? <MenuAside anchorId={menuId}>{aside}</MenuAside> : null}
    </>
  );
}
