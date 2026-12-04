const easternParts = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/New_York",
});

/** Minutes after midnight in Eastern time. */
function easternMinutes(isoTimestamp: string): number {
  const parts = easternParts.formatToParts(new Date(isoTimestamp));
  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  return hour * 60 + minute;
}

/** Eastern clock without the zone, e.g. "7:30 PM". */
export function easternClock(isoTimestamp: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  }).format(new Date(isoTimestamp));
}

/**
 * 7:00 PM through 8:30 PM ET is the early window. 9:30 PM ET or later is the
 * late window. A tip between them gets no tag.
 */
export function tipWindow(isoTimestamp: string): "Early window" | "Late window" | null {
  const minutes = easternMinutes(isoTimestamp);
  if (minutes >= 19 * 60 && minutes <= 20 * 60 + 30) return "Early window";
  if (minutes >= 21 * 60 + 30) return "Late window";
  return null;
}
