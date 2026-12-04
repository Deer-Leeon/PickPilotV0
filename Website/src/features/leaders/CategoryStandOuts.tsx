"use client";

import { useQueryStates } from "nuqs";
import { StandOutList } from "@/components/ui/StandOutList";
import type { LeaderFilter, LeaderWindow } from "@/lib/research/leaders";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { leaderParsers } from "./leadersParams";

export type LeaderStandOutLists = Record<LeaderWindow, Record<LeaderFilter, StandOut[]>>;

/** Shows the stand-outs for the category and sample selected on the Leaders board, which live in the URL (?cat=REB&window=l5). */
export function CategoryStandOuts({ lists }: { lists: LeaderStandOutLists }) {
  const [{ cat, window }] = useQueryStates(leaderParsers);
  return <StandOutList key={`${cat}:${window}`} items={lists[window][cat]} />;
}
