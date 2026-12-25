"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { routes } from "@/lib/routes";
import { PerformerRail } from "./PerformerRail";
import { useRailRows } from "./railRowsStore";

/** College Players' resting list: that night's lined players with a real sample. */
export function CollegeLeagueRail({ league, rows, date, today }: { league: string; rows: readonly BoardRow[]; date: string; today: string }) {
  const publish = useRailRows((store) => store.publish);
  const router = useRouter();
  useEffect(() => publish(rows), [publish, rows]);
  const night = date === today ? undefined : date;
  const hrefFor = (id: string) => routes.studioPlayers(league, id, night);
  return <PerformerRail rows={rows} onOpen={(id) => router.push(hrefFor(id))} hrefFor={hrefFor} />;
}
