"use client";

import { formatShortDate } from "@/lib/format";
import { chipOn, tabLabel, type FilterChip, type LogFilterChoice, type RankSection } from "@/lib/research/logFilters";
import { Chip } from "./FilterChip";

/** Tonight's opponent on each ranking chip, by chip id. */
export type TonightRanks = Readonly<Record<string, number | null>>;

const SECTIONS: readonly { id: RankSection; label: string }[] = [
  { id: "defense", label: "Team Defense" },
  { id: "play", label: "Play Types" },
  { id: "zone", label: "Shooting Zones" },
];

/** The rankings under their three headings. Play Types are whole-season ranks, so that heading says so and dates them. */
export function RankSections({
  chips,
  choice,
  tonightRanks,
  playRanksAsOf,
  onToggle,
}: {
  chips: readonly FilterChip[];
  choice: LogFilterChoice;
  tonightRanks?: TonightRanks;
  playRanksAsOf?: string;
  onToggle: (id: string) => void;
}) {
  if (chips.length === 0) return <p className="text-body text-fg-muted">None of these show up in this sample.</p>;
  return SECTIONS.map((section) => {
    const listed = chips.filter((chip) => chip.section === section.id);
    if (listed.length === 0) return null;
    return (
      <section key={section.id} data-rank-section={section.id} aria-label={section.label} className="flex flex-col gap-1.5">
        <h4 className="text-caption font-semibold text-fg-soft">
          {section.label}
          {section.id === "play" ? <span className="ml-1.5 font-medium text-fg-muted">Season rank{playRanksAsOf ? `, as of ${formatShortDate(playRanksAsOf)}` : ""}</span> : null}
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {listed.map((chip) => (
            <Chip key={chip.id} id={chip.id} label={tabLabel(chip)} on={chipOn(choice.chips, chip.id)} rank={tonightRanks?.[chip.id] ?? null} onToggle={onToggle} />
          ))}
        </div>
      </section>
    );
  });
}
