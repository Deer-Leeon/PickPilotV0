"use client";

import { Suspense, type ReactNode } from "react";
import { HoldSlot } from "./HoldSlot";
import { StudioPendingProvider } from "./StudioPending";

/**
 * The frame's skeleton covers the first load only. The loading line lives
 * above the hold, so a later navigation can keep the shell and still run the
 * line under the top bar until the next page is ready.
 */
export function StudioFrameGate({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <StudioPendingProvider>
        <HoldSlot fallback={fallback}>{children}</HoldSlot>
      </StudioPendingProvider>
    </Suspense>
  );
}
