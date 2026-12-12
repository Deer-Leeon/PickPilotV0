"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDownIcon } from "@/components/shell/icons";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import { AnchoredPopover, useAnchoredPopover } from "./AnchoredPopover";
import type { BottomSheetSize } from "./BottomSheet";
import { ChoiceJumps, ChoiceList, type ChoiceGroup, type ChoiceOption } from "./ChoiceList";
import { LazySheet } from "./LazySheet";
import { usePhoneLook } from "./phoneLook";
import { usePortalContainer } from "./ThemeScope";

interface ChoiceMenuProps {
  /** Names the list for screen readers, e.g. "Choose a date". It titles the phone sheet. */
  label: string;
  options: readonly ChoiceOption[];
  /** Headings and jumps for a long list. Options name their group by id. */
  groups?: readonly ChoiceGroup[];
  /** The option in use. It is marked and gets focus when the menu opens. */
  value: string | null;
  onSelect: (value: string) => void;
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
  /** Replaces the night list, e.g. while a team search is typed. Choosing here does not close the menu. */
  body?: (roomy: boolean) => ReactNode;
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
 * button. The popover code loads on the first hover, focus or press. On a
 * phone inside a design with the grab-handle look (Studio), the list opens
 * as a bottom sheet instead.
 */
export function ChoiceMenu({ label, options, groups, value, onSelect, lead, children, triggerLabel, wrap = false, align = "start", jumpBar, body, onVisibleGroup, onHighlight, aside, onOpenChange, menuClassName, sheetSize, sheetClassName, className, caret = true }: ChoiceMenuProps) {
  const { anchor, id, armed, arm, open, setOpen } = useAnchoredPopover();
  const wide = useMediaQuery(MEDIA.sm);
  const asSheet = usePhoneLook() === "studio" && !wide;
  const changeOpen = (next: boolean) => {
    if (next !== open) onOpenChange?.(next);
    setOpen(next);
  };
  const choose = (next: string) => {
    changeOpen(false);
    if (next !== value) onSelect(next);
  };
  const jumps = groups && groups.length > 1 ? groups : undefined;
  const bar = (roomy: boolean) =>
    jumpBar ? jumpBar(roomy) : jumps ? <ChoiceJumps groups={jumps} options={options} value={value} roomy={roomy} /> : null;
  const hasBar = Boolean(jumpBar || jumps);
  const list = (roomy: boolean) =>
    body ? (
      body(roomy)
    ) : (
      <ChoiceList
        options={options}
        groups={groups}
        value={value}
        onChoose={choose}
        lead={lead}
        onLead={() => changeOpen(false)}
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
        aria-haspopup="dialog"
        aria-label={triggerLabel}
        aria-expanded={open}
        aria-controls={open && !asSheet ? id : undefined}
        onFocus={arm}
        onPointerEnter={arm}
        onPointerDown={arm}
        onClick={() => {
          arm();
          changeOpen(!open);
        }}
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
      {asSheet ? (
        <LazySheet
          open={open}
          onOpenChange={changeOpen}
          title={label}
          side="bottom"
          size={sheetSize}
          className={sheetClassName}
          banner={hasBar ? bar(true) : undefined}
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
          onOpenChange={changeOpen}
          side="bottom"
          align={align}
          takeFocus
          label={label}
          className={cn(
            "min-w-56",
            hasBar ? "flex flex-col overflow-hidden" : "overflow-y-auto p-1.5",
            // A menu that sets its own cap must not also receive max-h-80. cn keeps both, and the first cap can win.
            menuClassName?.includes("max-h-") ? menuClassName : cn("max-h-80", menuClassName),
          )}
        >
          {hasBar ? (
            <>
              {bar(false)}
              <div className="min-h-0 flex-1 overflow-y-auto p-1.5">{list(false)}</div>
            </>
          ) : (
            list(false)
          )}
        </AnchoredPopover>
      )}
      {!asSheet && open && aside ? <MenuAside anchorId={id}>{aside}</MenuAside> : null}
    </>
  );
}

const ASIDE_WIDTH = 288;
const ASIDE_GAP = 8;
const ASIDE_MARGIN = 12;

/** How tall the card's games want to be, apart from the height it was given. */
function slateHeight(menuHeight: number, preview: Element | null): number {
  const list = preview?.querySelector("ul");
  if (!(preview instanceof HTMLElement) || !list) return menuHeight;
  const rows = [...list.children].reduce((sum, row) => sum + (row instanceof HTMLElement ? row.offsetHeight : 0), 0);
  const style = getComputedStyle(list);
  const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  return Math.ceil(preview.clientHeight - list.clientHeight + pad + rows) + 1;
}

/** Hangs a card off the desktop menu, on the side that stays on screen. A long night grows down to the window. */
function MenuAside({ anchorId, children }: { anchorId: string; children: ReactNode }) {
  const container = usePortalContainer();
  const portalRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ top: number; left: number; height: number } | null>(null);
  useLayoutEffect(() => {
    let frame = 0;
    let frames = 0;
    let observer: MutationObserver | null = null;
    const place = () => {
      const node = document.getElementById(anchorId);
      const rect = node?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        const top = rect.top;
        const menuHeight = rect.height;
        const maxHeight = Math.max(menuHeight, window.innerHeight - top - ASIDE_MARGIN);
        const preview = portalRef.current?.querySelector("[data-slate-preview]") ?? null;
        const height = Math.min(maxHeight, Math.max(menuHeight, slateHeight(menuHeight, preview)));
        const left = rect.right + ASIDE_GAP + ASIDE_WIDTH <= window.innerWidth - ASIDE_MARGIN ? rect.right + ASIDE_GAP : Math.max(ASIDE_MARGIN, rect.left - ASIDE_GAP - ASIDE_WIDTH);
        setBox((current) => (current && current.top === top && current.left === left && current.height === height ? current : { top, left, height }));
        const host = portalRef.current;
        if (host && !observer) {
          observer = new MutationObserver(place);
          observer.observe(host, { childList: true, subtree: true, characterData: true });
        }
      }
      // The menu's position settles a moment after it opens.
      if (frames < 20) {
        frames += 1;
        frame = requestAnimationFrame(place);
      }
    };
    place();
    const settle = () => {
      frames = 0;
      cancelAnimationFrame(frame);
      place();
    };
    window.addEventListener("resize", settle);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", settle);
    };
  }, [anchorId]);
  if (!box) return null;
  return createPortal(
    <div ref={portalRef} className="fixed z-50 w-[18rem]" style={{ top: box.top, left: box.left, height: box.height }}>
      {children}
    </div>,
    container ?? document.body,
  );
}
