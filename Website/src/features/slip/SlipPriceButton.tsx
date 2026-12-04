"use client";

import type { ReactNode } from "react";
import { useSportsbook } from "@/components/media/sportsbooks";
import { PriceButton, type PriceCheck } from "@/components/research/PriceButton";
import { formatOdds } from "@/lib/research/odds";
import type { SlipLeg } from "./slipStore";
import { useSlipStore } from "./slipStore";
import { useIsInSlip } from "./useSlip";

/** A price wired to its slip leg: pressing it saves the pick, pressing again takes it off. */
export function SlipPriceButton({
  leg,
  best = false,
  label,
  rest,
  check,
  className,
  children,
  "data-flash": flash,
}: {
  leg: SlipLeg;
  /** The data marks this price as the best line. */
  best?: boolean;
  /** Overrides the default "title at -108, FanDuel". */
  label?: string;
  rest?: string;
  check?: PriceCheck;
  className?: string;
  children: ReactNode;
  "data-flash"?: string;
}) {
  const saved = useIsInSlip(leg.id);
  const toggle = useSlipStore((state) => state.toggle);
  const bookName = useSportsbook(leg.book)?.name ?? leg.book;
  return (
    <PriceButton
      saved={saved}
      onToggle={() => toggle(leg)}
      label={label ?? `${leg.title} at ${formatOdds(leg.price)}${bookName ? `, ${bookName}` : ""}`}
      best={best}
      rest={rest}
      check={check}
      className={className}
      data-flash={flash}
    >
      {children}
    </PriceButton>
  );
}
