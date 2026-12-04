"use client";

import { useHydrated } from "@/hooks/useHydrated";
import { useSlipStore, type SlipLeg } from "./slipStore";

const NO_LEGS: SlipLeg[] = [];

/**
 * The slip as components should read it. Until the page has hydrated it
 * reports an empty slip, which is what the server rendered.
 */
export function useSlip() {
  const hydrated = useHydrated();
  const legs = useSlipStore((state) => state.legs);
  const toggle = useSlipStore((state) => state.toggle);
  const remove = useSlipStore((state) => state.remove);
  const clear = useSlipStore((state) => state.clear);

  return {
    hydrated,
    legs: hydrated ? legs : NO_LEGS,
    toggle,
    remove,
    clear,
  };
}

/** Whether one leg is on the slip. Re-renders only when that answer changes. */
export function useIsInSlip(legId: string): boolean {
  const hydrated = useHydrated();
  const inSlip = useSlipStore((state) => state.legs.some((leg) => leg.id === legId));
  return hydrated && inSlip;
}
