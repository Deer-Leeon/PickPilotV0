import type { CourtZoneId } from "./broadcast/broadcastProps";
import { COURT_ZONES, type ZoneShare } from "./zones";

interface UsedZone {
  id: CourtZoneId;
  share: number;
  oppRank: number | null;
}

/** Where he shoots, and how tonight's defense ranks the zones he uses. "No zone data." when he has no shares. */
export function zoneReading(zones: readonly ZoneShare[], opponent: string): string {
  const used = usedZones(zones);
  const most = used.reduce<UsedZone | null>((best, zone) => (best === null || zone.share > best.share ? zone : best), null);
  if (!most) return "No zone data.";
  const lead = `${most.share}% of his shots are ${shotPhrase(most.id)}`;
  const ranks = rankClause(opponent, mentioned(most, used));
  return ranks ? `${lead}. ${ranks}` : `${lead}.`;
}

function usedZones(zones: readonly ZoneShare[]): UsedZone[] {
  return COURT_ZONES.flatMap(({ id }) => {
    const mine = zones.find((zone) => zone.zone === id);
    if (!mine || !Number.isFinite(mine.share)) return [];
    const rank = mine.oppRank;
    return [{ id, share: mine.share, oppRank: rank !== null && Number.isFinite(rank) ? rank : null }];
  });
}

/** The zone he uses most, when it has a rank, then the toughest and softest of the zones he uses. One rank said once. */
function mentioned(most: UsedZone, used: readonly UsedZone[]): UsedZone[] {
  const ranked = used.filter((zone) => zone.oppRank !== null);
  const toughest = ranked.reduce<UsedZone | null>((best, zone) => (best === null || zone.oppRank! < best.oppRank! ? zone : best), null);
  const softest = ranked.reduce<UsedZone | null>((best, zone) => (best === null || zone.oppRank! > best.oppRank! ? zone : best), null);
  const same = ranked.length > 0 && ranked.every((zone) => zone.oppRank === ranked[0]?.oppRank);
  const picked: UsedZone[] = [];
  const add = (zone: UsedZone | null) => {
    if (!zone || zone.oppRank === null || picked.some((item) => item.id === zone.id)) return;
    picked.push(zone);
  };
  add(most);
  if (!same) {
    add(toughest);
    add(softest);
  } else if (picked.length === 0) add(toughest);
  return picked;
}

function rankClause(opponent: string, zones: readonly UsedZone[]): string | null {
  if (zones.length === 0) return null;
  const bits = zones.map((zone) => `${ordinal(zone.oppRank!)} ${rankPhrase(zone.id)}`);
  const list = bits.length === 1 ? bits[0] : bits.length === 2 ? `${bits[0]} and ${bits[1]}` : `${bits.slice(0, -1).join(", ")}, and ${bits.at(-1)}`;
  return `${opponent} is ${list}.`;
}

function shotPhrase(id: CourtZoneId): string {
  switch (id) {
    case "paint": return "in the paint";
    case "atb3": return "above the break";
    case "rc3": return "from the right corner";
    case "lc3": return "from the left corner";
    case "mid": return "from mid-range";
  }
}

function rankPhrase(id: CourtZoneId): string {
  switch (id) {
    case "paint": return "against the paint";
    case "atb3": return "above the break";
    case "rc3": return "from the right corner";
    case "lc3": return "from the left corner";
    case "mid": return "from mid-range";
  }
}

function ordinal(rank: number): string {
  const mod100 = rank % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rank}th`;
  switch (rank % 10) {
    case 1: return `${rank}st`;
    case 2: return `${rank}nd`;
    case 3: return `${rank}rd`;
    default: return `${rank}th`;
  }
}
