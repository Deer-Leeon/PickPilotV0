import type { ReactNode } from "react";
import { SourceMark } from "@/components/ui/SourceMark";
import { STUDIO_MATCHUP_SECTION_LABELS, STUDIO_MATCHUP_SECTIONS, type StudioMatchupSection } from "@/lib/routes";
import { groupTitle } from "../shared/styles";
import { sectionElementId } from "./matchupOptions";

/** One section of the Matchup page: its heading, the controls that only it uses, and its cards. */
export function MatchupSection({
  section,
  besideTitle,
  controls,
  filters,
  mark,
  children,
}: {
  section: StudioMatchupSection;
  /** Sits with the title, and stays there when the other controls change. */
  besideTitle?: ReactNode;
  controls?: ReactNode;
  /** The sample switch, on its own row under the title. */
  filters?: ReactNode;
  /** The section's light. Left out, the block is still made up. `false` means the block has nothing to mark. */
  mark?: ReactNode | false;
  children: ReactNode;
}) {
  const id = sectionElementId(section);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={section === STUDIO_MATCHUP_SECTIONS[0] ? "pt-4" : "pt-10"}>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          {/* Focusable so a shortcut can move focus here; it is not a stop in the tab order. */}
          <h2 id={`${id}-title`} tabIndex={-1} className={`${groupTitle} flex shrink-0 items-center gap-2 focus:outline-none`}>
            {mark === false ? null : (mark ?? <SourceMark source="mock" />)}
            {STUDIO_MATCHUP_SECTION_LABELS[section]}
          </h2>
          {besideTitle}
        </div>
        {controls ? <div className="ml-auto">{controls}</div> : null}
      </div>
      {filters ? <div className="mb-3 min-w-0">{filters}</div> : null}
      {children}
    </section>
  );
}
