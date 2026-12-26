"use client";

import { useEffect, useEffectEvent, useMemo, useRef, type RefObject } from "react";
import { useRecentStore } from "@/components/shell/recentStore";
import type { GameStatus } from "@/data/types";
import { useSectionSpy } from "@/hooks/useSectionSpy";
import {
  matchupDefaultSection,
  matchupOpensLiveAtTip,
  matchupParentFor,
  matchupParentsFor,
  matchupSectionShown,
  matchupSectionsForParent,
  type MatchupParent,
  type StudioMatchupSection,
  type StudioMatchupView,
} from "@/lib/routes";
import { useStudioMatchupSection } from "../studioParams";
import { sectionElementId } from "./matchupOptions";

interface MatchupSectionsOptions {
  container: RefObject<HTMLElement | null>;
  gameId: string;
  date: string;
  league: string;
  status: GameStatus;
  view: Omit<StudioMatchupView, "section">;
}

/**
 * The parent tab and the section being read, kept in the URL as the reader
 * scrolls, so Back from a player lands on it again. The game and every choice
 * are remembered too, so a "Research matchup" link back to this game opens it
 * the same way.
 */
export function useMatchupSections({ container, gameId, date, league, status, view }: MatchupSectionsOptions) {
  const [requested, setRequested] = useStudioMatchupSection();
  const setLastMatchup = useRecentStore((state) => state.setLastMatchup);
  const current = matchupSectionShown(league, status, requested);
  const parent = matchupParentFor(league, status, current);
  const parents = matchupParentsFor(league, status);
  const sections = useMemo(() => matchupSectionsForParent(league, status, parent), [league, status, parent]);
  const fallback = matchupDefaultSection(league, status);
  const lastPre = useRef<StudioMatchupSection>("odds");
  const seenGame = useRef({ gameId, status });
  useEffect(() => {
    if (parent === "pre" && current !== "game") lastPre.current = current;
  }, [parent, current]);

  const writeSection = (next: StudioMatchupSection) => {
    void setRequested(next === fallback ? null : next);
  };

  const spy = useSectionSpy({
    container,
    ids: sections,
    elementId: sectionElementId,
    onChange: (next) => writeSection(next),
  });

  const restore = useEffectEvent(() => {
    const before = seenGame.current;
    seenGame.current = { gameId, status };
    if (before.gameId === gameId && matchupOpensLiveAtTip(league, before.status, status)) {
      writeSection("game");
      container.current?.scrollTo({ top: 0 });
      return;
    }
    if (requested && current !== requested) writeSection(current);
    if (parent !== "pre" || current === "odds" || spy.read() === current) return;
    spy.scrollTo(current, "auto");
  });
  // Not a layout effect: the scroll area is an ancestor, and its ref is not attached yet when this one's layout effects run.
  // The spy's first reading waits a frame, so the jump still comes first and the top is never reported.
  useEffect(() => {
    restore();
  }, [gameId, status]);

  const { window: sample, players, share, dist, bench, team, compare, attack, stat, rotation } = view;
  useEffect(() => {
    setLastMatchup({ gameId, date, window: sample, players, share, dist, bench, team, compare, attack, stat, rotation, section: current });
  }, [setLastMatchup, gameId, date, sample, players, share, dist, bench, team, compare, attack, stat, rotation, current]);

  const jump = (next: StudioMatchupSection) => {
    spy.scrollTo(next);
    document.getElementById(`${sectionElementId(next)}-title`)?.focus({ preventScroll: true });
  };

  const selectParent = (next: MatchupParent) => {
    if (next === parent) return;
    if (next === "pre") {
      const section = lastPre.current;
      writeSection(section);
      requestAnimationFrame(() => {
        if (section === "odds") container.current?.scrollTo({ top: 0 });
        else jump(section);
      });
      return;
    }
    writeSection("game");
    container.current?.scrollTo({ top: 0 });
  };

  return { active: spy.active ?? current, jump, parent, parents, sections, current, selectParent };
}
