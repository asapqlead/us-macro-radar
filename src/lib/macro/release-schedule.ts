import { parseISO, startOfWeek } from "date-fns";
import type { CalendarEvent } from "@/types/macro";

const easternDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
});
const easternOffset = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", timeZoneName: "shortOffset",
});

export function releaseWeekStart(asOf: Date) {
  return startOfWeek(parseISO(easternDate.format(asOf)), { weekStartsOn: 1 });
}

export function releaseTimestamp(date: string, time: string): number {
  const wallTime = Date.parse(`${date}T${time || "08:30:00"}Z`);
  if (!Number.isFinite(wallTime)) return NaN;
  // Try both Eastern offsets and verify the one in force at the release instant.
  for (const hours of [4, 5]) {
    const instant = wallTime + hours * 3_600_000;
    const offset = easternOffset.formatToParts(instant).find(part => part.type === "timeZoneName");
    if (offset?.value === `GMT-${hours}`) return instant;
  }
  return NaN;
}

export function nextMajorRelease(events: CalendarEvent[], now: number) {
  let next: { event: CalendarEvent; instant: number } | undefined;
  for (const event of events) {
    if (!event.isMajor) continue;
    const instant = releaseTimestamp(event.releaseDate, event.releaseTime);
    if (instant > now && (!next || instant < next.instant)) next = { event, instant };
  }
  return next;
}
