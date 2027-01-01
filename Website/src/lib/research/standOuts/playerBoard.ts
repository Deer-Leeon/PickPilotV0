import { formatPercent } from "@/lib/format";
import type { ResearchLinks } from "@/lib/routes";
import { chartSamplePatch, boardOffer, readBoardFilters, writeBoardFilters, type BoardQuery } from "../broadcast/boardFilters";
import { bestPerPlayer, boardProps } from "../broadcast/boardProps";
import type { BoardSample } from "../broadcast/boardSample";
import type { BoardRow } from "../broadcast/playerBoard";
import { isOut } from "../injuryMark";
import { STAT_FAMILIES } from "../stats";
import { defenseTone } from "./splits";
import { FIGURE_MAX_LENGTH, MIN_STAND_OUT_SAMPLE, hitRateTone, pickStandOuts, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";
import { overRecord, samplePhrase } from "./wording";

/**
 * The Players board, when the address names no one: a high hit rate over the
 * sample, a low one, and a soft defense. Each player has one finding of each
 * kind. A short sample, a missing line and a player ruled out stay out.
 * With a player in the address, the panel keeps the chart and zone findings.
 */
export function playerBoardStandOuts(
  listed: readonly BoardRow[],
  links: ResearchLinks,
  { sample = "l10", keep }: { sample?: BoardSample; keep?: Record<string, string | null> } = {},
): StandOut[] {
  const rows = listed.filter((row) => !isOut(row.injury));
  const carried = keep ?? (sample === "l10" ? undefined : chartSamplePatch(sample));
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
        text: overRecord(row.line, row.stat, row.hits, row.total, samplePhrase(sample, row.total), { milestone: row.milestone, book: row.book }),
        href: carried ? links.player(row.id, row.stat, carried) : links.player(row.id, row.stat),
        targets: [standOutTargets.boardProp(row.id, row.stat), standOutTargets.player(row.id)],
      },
    ];
  });
  rates.sort((a, b) => strength(b) - strength(a));

  const defenses = rows.flatMap((row): StandOut[] => {
    if (row.defenseRank === null || row.line === null || row.stat === null || row.bars.length < MIN_STAND_OUT_SAMPLE) return [];
    if (defenseTone(row.defenseRank) !== "good" || STAT_FAMILIES[row.stat].lowerIsBetter) return [];
    const figure = `#${row.defenseRank}`;
    if (figure.length > FIGURE_MAX_LENGTH) return [];
    return [
      {
        id: `board-def:${row.id}`,
        tone: "good",
        subject: row.name,
        figure,
        text: "Soft matchup",
        href: carried ? links.player(row.id, row.stat, carried) : links.player(row.id, row.stat),
        targets: [standOutTargets.boardProp(row.id, row.stat), standOutTargets.player(row.id)],
      },
    ];
  });
  defenses.sort((a, b) => rankOf(b) - rankOf(a));

  return pickStandOuts([strongest(rates), strongest(defenses)]);
}

/** The findings for the games, stats and sample an address asks for. The route and the page both read them here. */
export function filteredBoardStandOuts(rows: readonly BoardRow[], query: BoardQuery, links: ResearchLinks): StandOut[] {
  const filters = readBoardFilters(query, boardOffer(rows));
  const keep = { ...writeBoardFilters(filters), ...chartSamplePatch(filters.sample) };
  const plain = Object.values(keep).every((value) => value === null);
  return playerBoardStandOuts(boardProps(rows, { ...filters, sort: null }).shown, links, { sample: filters.sample, keep: plain ? undefined : keep });
}

/** Findings of one kind share an id per player, so the first one stands for him. */
function strongest(ranked: readonly StandOut[]): StandOut[] {
  return bestPerPlayer(ranked);
}

function strength(item: StandOut): number {
  return Math.abs(Number(item.figure?.replace("%", "")) / 100 - 0.5);
}

function rankOf(item: StandOut): number {
  return Number(item.figure?.replace("#", ""));
}
