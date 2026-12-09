"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PlaceholderMark } from "@/components/preview/PreviewChrome";
import { ChevronDownIcon } from "@/components/shell/icons";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { League } from "@/data/types";
import { cn } from "@/lib/cn";
import { routes, switchLeagueHref } from "@/lib/routes";
import { withStudioPalette, type StudioPalette } from "../studioParams";

/** 44px tall, the smallest tap target on a phone. */
const TRIGGER = "h-11 gap-1 px-1.5";

interface StudioLeagueMenuProps {
  league: League;
  /** Every league, in menu order. */
  leagues: readonly League[];
  palette: StudioPalette;
}

/**
 * The phone's brand button, where the wordmark and league chip do not fit:
 * the mark opens Games and the list of leagues. Choosing another league keeps
 * the Studio page.
 */
export function StudioLeagueMenu({ league, leagues, palette }: StudioLeagueMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return (
    <ChoiceMenu
      label="Choose a league"
      triggerLabel="PickPilot menu"
      value={league.id}
      onSelect={(leagueId) => router.push(switchLeagueHref(pathname, search, leagueId))}
      lead={{ label: "Games", href: withStudioPalette(routes.studioGames(league.id), palette) }}
      options={leagues.map((entry) => ({ value: entry.id, label: `${entry.emoji} ${entry.name}`, detail: `${entry.seasonLabel} season` }))}
      className={TRIGGER}
    >
      <PlaceholderMark />
    </ChoiceMenu>
  );
}

/** The menu's button as drawn before the URL is read, so the bar does not move when it arrives. */
export function StudioLeagueMenuFallback() {
  return (
    <span className={cn("flex items-center", TRIGGER)}>
      <PlaceholderMark />
      <ChevronDownIcon className="size-3.5 shrink-0 text-fg-subtle" />
    </span>
  );
}
