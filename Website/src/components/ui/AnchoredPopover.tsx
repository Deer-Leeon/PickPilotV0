"use client";

import { lazy, Suspense, useId, useRef, useState } from "react";
import type { AnchoredPopoverBodyProps } from "./AnchoredPopoverBody";

const AnchoredPopoverBody = lazy(() => import("./AnchoredPopoverBody"));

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

/** A popover beside its anchor button. Nothing loads until the anchor is armed. */
export function AnchoredPopover({ armed, ...rest }: AnchoredPopoverProps) {
  if (!armed) return null;
  return (
    <Suspense fallback={null}>
      <AnchoredPopoverBody {...rest} />
    </Suspense>
  );
}
