"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PlaceholderMark } from "@/components/preview/PreviewChrome";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { League } from "@/data/types";
import { cn } from "@/lib/cn";
import { routes, switchLeagueHref } from "@/lib/routes";
import { useStampStudio } from "../studioParams";

/** 44px square, so the mark stays a thumb target beside the season pills. */
const TRIGGER = "size-11 justify-center gap-0 p-0";

interface StudioLeagueMenuProps {
  league: League;
  /** Every league, in menu order. */
  leagues: readonly League[];
}

/**
 * The phone's brand button, where the wordmark and league chip do not fit:
 * the mark opens Games and the list of leagues. Choosing another league keeps
 * the Studio page.
 */
export function StudioLeagueMenu({ league, leagues }: StudioLeagueMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const stamp = useStampStudio();
  return (
    <ChoiceMenu
      label="Choose a league"
      triggerLabel="PickPilot menu"
      value={league.id}
      onSelect={(leagueId) => router.push(switchLeagueHref(pathname, search, leagueId))}
      lead={{ label: "Games", href: stamp(routes.studioGames(league.id)) }}
      options={leagues.map((entry) => ({ value: entry.id, label: `${entry.emoji} ${entry.name}`, detail: `${entry.seasonLabel} season` }))}
      caret={false}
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
    </span>
  );
}
