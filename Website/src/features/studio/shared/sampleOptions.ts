import { sampleOptions } from "@/lib/research/sample";

/** The matchup tab's sample choices. Short windows first, as the bettor reads them. */
export const MATCHUP_SAMPLE_OPTIONS = sampleOptions(["l3", "l5", "season"] as const);
