import { MEDIA, useMediaQuery } from "./useMediaQuery";

/** Where a sheet comes from: the bottom on a phone, where a side sheet would cover the whole screen, and `wide` from 640px up. */
export function useSheetSide<Side extends "left" | "right">(wide: Side): Side | "bottom" {
  return useMediaQuery(MEDIA.sm) ? wide : "bottom";
}
