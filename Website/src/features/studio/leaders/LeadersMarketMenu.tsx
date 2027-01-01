"use client";

import { statChoices } from "@/components/research/statChoices";
import { CONTROL_FILL } from "@/components/ui/Button";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import { cn } from "@/lib/cn";
import { leaderMarketLabel, readLeaderMarket, type LeaderMarketOffer, type StudioMarket } from "@/lib/research/studio/studioLeaders";

/** Every stat posted on the night, grouped. */
export function LeadersMarketMenu({ offer, market, onMarket }: { offer: LeaderMarketOffer; market: StudioMarket; onMarket: (market: StudioMarket) => void }) {
  const { groups, options } = statChoices(offer.stats, (stat) => String(offer.counts.get(stat) ?? ""));
  const label = leaderMarketLabel(market);
  const lead = [{ value: "ALL", label: leaderMarketLabel("ALL"), detail: String(offer.total) }, ...(market === "COMBO" ? [{ value: "COMBO", label }] : [])];
  return (
    <ChoiceMenu
      label="Choose a market"
      triggerLabel={`Market: ${label}`}
      options={[...lead, ...options]}
      groups={groups}
      value={market}
      onSelect={(next) => onMarket(readLeaderMarket(next))}
      menuClassName="w-80 max-h-[28rem]"
      className={cn("min-h-9 justify-between text-label font-semibold text-fg! max-sm:min-h-11", CONTROL_FILL, market !== "ALL" && "bg-selected! text-selected-fg! [&_svg]:text-selected-fg!")}
    >
      {label}
    </ChoiceMenu>
  );
}
