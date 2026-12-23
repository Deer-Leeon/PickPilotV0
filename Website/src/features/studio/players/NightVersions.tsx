"use client";

import { useLayoutEffect } from "react";
import { noteNightVersions } from "./visitedNights";

/** Hands the layout's night names to the nights the browser holds, so only a night whose data changed is loaded again. */
export function NightVersions({ versions }: { versions: Readonly<Record<string, string>> }) {
  useLayoutEffect(() => {
    noteNightVersions(versions);
  }, [versions]);
  return null;
}
