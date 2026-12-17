import { formatPercent } from "@/lib/format";
import type { ResearchLinks } from "@/lib/routes";
import type { BoardRow } from "../broadcast/playerBoard";
import { defenseTone } from "./splits";
import { FIGURE_MAX_LENGTH, MIN_STAND_OUT_SAMPLE, hitRateTone, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";
import { overRecord, samplePhrase } from "./wording";

/**
 * The Players board, when the address names no one: a high last-10 hit rate,
 * a low one, and a soft defense. A short sample and a missing line stay out.
 * With a player in the address, the panel keeps the chart and zone findings.
 */
export function playerBoardStandOuts(rows: readonly BoardRow[], links: ResearchLinks): StandOut[] {
  const rates = rows.flatMap((row): StandOut[] => {
    if (row.hits === null || row.total === null || row.rate === null || row.line === null || row.stat === null) return [];
    const tone = hitRateTone(row.hits, row.total);
    if (!tone) return [];
    const figure = formatPercent(row.rate);
    if (figure.length > FIGURE_MAX_LENGTH) return [];
    return [
      {
        id: `board-rate:${row.id}`,
        tone,
        subject: row.name,
        figure,
        text: overRecord(row.line, row.stat, row.hits, row.total, samplePhrase("l10", row.total)),
        href: links.player(row.id, row.stat),
        targets: [standOutTargets.player(row.id)],
      },
    ];
  });
  rates.sort((a, b) => strength(b) - strength(a));

  const defenses = rows.flatMap((row): StandOut[] => {
    if (row.defenseRank === null || row.line === null || row.stat === null || row.bars.length < MIN_STAND_OUT_SAMPLE) return [];
    if (defenseTone(row.defenseRank) !== "good") return [];
    const figure = `#${row.defenseRank}`;
    if (figure.length > FIGURE_MAX_LENGTH) return [];
    return [
      {
        id: `board-def:${row.id}`,
        tone: "good",
        subject: row.name,
        figure,
        text: "Soft matchup",
        href: links.player(row.id, row.stat),
        targets: [standOutTargets.player(row.id)],
      },
    ];
  });
  defenses.sort((a, b) => rankOf(b) - rankOf(a));

  return pickStandOuts([rates, defenses]);
}

function strength(item: StandOut): number {
  return Math.abs(Number(item.figure?.replace("%", "")) / 100 - 0.5);
}

function rankOf(item: StandOut): number {
  return Number(item.figure?.replace("#", ""));
}
