import type { ReactNode } from "react";
import { GAME_SECTIONS, GAME_SECTION_LABELS, type GameSection } from "@/lib/routes";
import { groupTitle } from "../shared/styles";
import { sectionElementId } from "./matchupOptions";

/** One section of the Matchup page: its heading, the controls that only it uses, and its cards. */
export function MatchupSection({ section, controls, children }: { section: GameSection; controls?: ReactNode; children: ReactNode }) {
  const id = sectionElementId(section);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={section === GAME_SECTIONS[0] ? "pt-4" : "pt-10"}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* Focusable so a shortcut can move focus here; it is not a stop in the tab order. */}
        <h2 id={`${id}-title`} tabIndex={-1} className={`${groupTitle} focus:outline-none`}>
          {GAME_SECTION_LABELS[section]}
        </h2>
        {controls}
      </div>
      {children}
    </section>
  );
}
