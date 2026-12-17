"use client";

import { useId, useRef, useState } from "react";
import AnchoredPopoverBody, { type AnchoredPopoverBodyProps } from "./AnchoredPopoverBody";

/**
 * State for a popover anchored to a button. Call `arm()` on the first hover,
 * focus or press so the popover code starts loading before it is needed.
 */
export function useAnchoredPopover() {
  const anchor = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [armed, setArmed] = useState(false);
  const [open, setOpen] = useState(false);
  return { anchor, id, armed, arm: () => setArmed(true), open, setOpen };
}

type AnchoredPopoverProps = AnchoredPopoverBodyProps & {
  /** Nothing loads until this is true. */
  armed: boolean;
};

/** A popover beside its anchor button. It stays unmounted until the anchor is armed. */
export function AnchoredPopover({ armed, ...rest }: AnchoredPopoverProps) {
  if (!armed) return null;
  return <AnchoredPopoverBody {...rest} />;
}
