"use client";

import { useEffect, useState } from "react";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { sameStandOutRows, settleStandOutRows, standOutSignature, STAND_OUT_LEAVE_MS, type StandOutRowState } from "./standOutRows";

/**
 * Follows the list across filter changes. The first paint arrives in order.
 * After that, a finding that is still there stays put.
 */
export function useStandOutRows(items: readonly StandOut[]): StandOutRowState[] {
  const [rows, setRows] = useState<StandOutRowState[]>(() => items.map((item) => ({ item, motion: "enter" })));
  const [seen, setSeen] = useState(() => standOutSignature(items));
  const signature = standOutSignature(items);
  // Settle while rendering so a filter change updates the rows in the same paint, without an effect.
  if (seen !== signature) {
    setSeen(signature);
    setRows((current) => {
      const placed = settleStandOutRows(current, items);
      return sameStandOutRows(current, placed) ? current : placed;
    });
  }

  useEffect(() => {
    if (!rows.some((row) => row.motion === "leave")) return;
    const timeout = window.setTimeout(() => {
      setRows((current) => current.filter((row) => row.motion !== "leave"));
    }, STAND_OUT_LEAVE_MS);
    return () => window.clearTimeout(timeout);
  }, [rows]);

  // The first arrival staggers in. After that, a row that was already in the list must not play it again when a filter brings it on screen.
  useEffect(() => {
    if (!rows.some((row) => row.motion === "enter")) return;
    const timeout = window.setTimeout(() => {
      setRows((current) =>
        current.some((row) => row.motion === "enter") ? current.map((row) => (row.motion === "enter" ? { item: row.item, motion: "stay" } : row)) : current,
      );
    }, 700);
    return () => window.clearTimeout(timeout);
  }, [rows]);

  return rows;
}
