import type { CourtZoneId } from "./broadcast/broadcastProps";

/** The five shot zones, in the order every list of them uses. */
export const COURT_ZONES: readonly { id: CourtZoneId; label: string }[] = [
  { id: "atb3", label: "Above the break" },
  { id: "paint", label: "Paint" },
  { id: "rc3", label: "Right corner 3" },
  { id: "lc3", label: "Left corner 3" },
  { id: "mid", label: "Mid-range" },
];

export const ZONE_LABEL = Object.fromEntries(COURT_ZONES.map((zone) => [zone.id, zone.label])) as Record<CourtZoneId, string>;

export interface ZoneShare {
  zone: CourtZoneId;
  share: number;
  oppRank: number | null;
}

export interface ZoneRow {
  id: CourtZoneId;
  label: string;
  /** Player A's share, null when he has none stored for the zone. */
  share: number | null;
  /** The opponent's defensive rank against the zone, null when unknown. */
  oppRank: number | null;
  /** Player B's share, null when there is no B or he has none stored. */
  partnerShare: number | null;
}

/** One row per zone either player has a share in, in `COURT_ZONES` order. */
export function zoneRows(zones: readonly ZoneShare[], partnerZones: readonly ZoneShare[] | null = null): ZoneRow[] {
  return COURT_ZONES.flatMap(({ id, label }) => {
    const mine = zones.find((item) => item.zone === id);
    const other = partnerZones?.find((item) => item.zone === id);
    if (!mine && !other) return [];
    return [{ id, label, share: mine?.share ?? null, oppRank: mine?.oppRank ?? null, partnerShare: other?.share ?? null }];
  });
}
