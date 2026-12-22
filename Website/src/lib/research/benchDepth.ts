import type { BenchDepth, BenchGame, BenchGameLine, BenchSample, ClubBenchDepth } from "@/data/types";

/** The Bench switch: the last 10 games, then the season. */
export const BENCH_SAMPLES: readonly BenchSample[] = ["l10", "season"];

/** How many games the short sample takes. */
const LAST_GAMES = 10;

/** The starters a club names each night. */
const STARTERS = 5;

function played(line: BenchGameLine): boolean {
  return line.min !== null && line.min > 0;
}

/** A game counts once its five flagged starters all played. Anyone with no minutes is not in it. */
function qualifying(game: BenchGame): BenchGameLine[] | null {
  const lines = game.lines.filter(played);
  return lines.filter((line) => line.starter).length === STARTERS ? lines : null;
}

/**
 * Starters against the bench, per game, over the sample.
 * Games arrive oldest first. Last 10 is the newest ten that count; the season is every one.
 * No qualifying games, or no minutes at all, is null, never a zero line.
 */
export function benchDepth(games: readonly BenchGame[], sample: BenchSample): BenchDepth | null {
  const counted = games.flatMap((game) => {
    const lines = qualifying(game);
    return lines ? [lines] : [];
  });
  const shown = sample === "l10" ? counted.slice(-LAST_GAMES) : counted;
  if (shown.length === 0) return null;
  const totals = { starters: { min: 0, pts: 0 }, bench: { min: 0, pts: 0 } };
  for (const lines of shown) {
    for (const line of lines) {
      const group = line.starter ? totals.starters : totals.bench;
      group.min += line.min ?? 0;
      group.pts += line.pts;
    }
  }
  const minutes = totals.starters.min + totals.bench.min;
  if (minutes <= 0) return null;
  const perGame = (value: number) => value / shown.length;
  return {
    games: shown.length,
    starterMinShare: totals.starters.min / minutes,
    starters: { min: perGame(totals.starters.min), pts: perGame(totals.starters.pts) },
    bench: { min: perGame(totals.bench.min), pts: perGame(totals.bench.pts) },
  };
}

/** Both samples at once, so the page can switch between them without the box scores. */
export function benchDepthBySample(games: readonly BenchGame[]): ClubBenchDepth {
  return { l10: benchDepth(games, "l10"), season: benchDepth(games, "season") };
}
