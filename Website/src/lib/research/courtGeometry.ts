import type { ShotZoneId } from "@/data/types";

/** Names shared by the player page and the studio court. */
export const ZONE_LABELS: Record<ShotZoneId, { name: string; short: string }> = {
  atb3: { name: "Above the Break 3", short: "ATB3" },
  rim: { name: "Restricted Area (Rim)", short: "RIM" },
  mid: { name: "Mid-Range", short: "MID" },
  lc3: { name: "Left Corner 3", short: "LC3" },
  rc3: { name: "Right Corner 3", short: "RC3" },
  paint: { name: "In The Paint (Non-RA)", short: "PAINT" },
};

/** Court areas on the 500 x 420 half-court drawing, hoop at the top. Drawn back to front. */
export const ZONE_SHAPES: { zone: ShotZoneId; d: string }[] = [
  { zone: "atb3", d: "M 10,155 L 76,155 A 195,195 0 0,0 424,155 L 490,155 L 490,410 L 10,410 Z" },
  { zone: "lc3", d: "M 10,10 H 76 V 155 H 10 Z" },
  { zone: "rc3", d: "M 424,10 H 490 V 155 H 424 Z" },
  { zone: "mid", d: "M 76,10 L 170,10 L 170,190 L 330,190 L 330,10 L 424,10 L 424,155 A 195,195 0 0,1 76,155 Z" },
  { zone: "paint", d: "M 170,10 H 330 V 190 H 170 Z" },
  { zone: "rim", d: "M 195,10 L 195,55 A 55,55 0 0,0 305,55 L 305,10 Z" },
];

export type CourtReadoutLayout = "wide" | "stacked" | "banner";

/** Where each zone's readout sits, and how big it is. */
export const READOUTS: Record<ShotZoneId, { x: number; y: number; w: number; h: number; layout: CourtReadoutLayout }> = {
  rim: { x: 250, y: 72, w: 108, h: 32, layout: "wide" },
  paint: { x: 250, y: 148, w: 108, h: 30, layout: "wide" },
  mid: { x: 122, y: 110, w: 88, h: 30, layout: "wide" },
  lc3: { x: 43, y: 82, w: 54, h: 44, layout: "stacked" },
  rc3: { x: 457, y: 82, w: 54, h: 44, layout: "stacked" },
  atb3: { x: 250, y: 310, w: 224, h: 40, layout: "banner" },
};
