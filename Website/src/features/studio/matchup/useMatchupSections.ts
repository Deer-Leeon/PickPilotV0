"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";
import { useRecentStore } from "@/components/shell/recentStore";
import { useSectionSpy } from "@/hooks/useSectionSpy";
import { STUDIO_MATCHUP_DEFAULTS, type StudioMatchupSection, type StudioMatchupView } from "@/lib/routes";
import { useStudioMatchupSection } from "../studioParams";
import { sectionElementId } from "./matchupOptions";

interface MatchupSectionsOptions {
  container: RefObject<HTMLElement | null>;
  gameId: string;
  date: string;
  view: Omit<StudioMatchupView, "section">;
  sections: readonly StudioMatchupSection[];
}

/**
 * The section being read, kept in the URL as the reader scrolls, so Back
 * from a player lands on it again. The game and every choice are remembered
 * too, so a "Research matchup" link back to this game opens it the same way.
 */
export function useMatchupSections({ container, gameId, date, view, sections }: MatchupSectionsOptions) {
  const [section, setSection] = useStudioMatchupSection();
  const setLastMatchup = useRecentStore((state) => state.setLastMatchup);
  const current = sections.includes(section) ? section : STUDIO_MATCHUP_DEFAULTS.section;
  const spy = useSectionSpy({
    container,
    ids: sections,
    elementId: sectionElementId,
    onChange: (next) => void setSection(next),
  });

  const restore = useEffectEvent(() => {
    if (current === STUDIO_MATCHUP_DEFAULTS.section || spy.read() === current) return;
    spy.scrollTo(current, "auto");
  });
  // Not a layout effect: the scroll area is an ancestor, and its ref is not attached yet when this one's layout effects run.
  // The spy's first reading waits a frame, so the jump still comes first and the top is never reported.
  useEffect(() => {
    restore();
  }, []);

  const { window: sample, players, share, dist, bench, team, compare, attack, stat, rotation } = view;
  useEffect(() => {
    setLastMatchup({ gameId, date, window: sample, players, share, dist, bench, team, compare, attack, stat, rotation, section: current });
  }, [setLastMatchup, gameId, date, sample, players, share, dist, bench, team, compare, attack, stat, rotation, current]);

  const jump = (next: StudioMatchupSection) => {
    spy.scrollTo(next);
    document.getElementById(`${sectionElementId(next)}-title`)?.focus({ preventScroll: true });
  };

  return { active: spy.active, jump };
}
