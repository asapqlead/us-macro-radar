import { describe, it, expect } from "vitest";
import { formatCalendarEventDateTime, formatSpecificDate } from "@/lib/utils";
import { generateCalendarEvents } from "@/lib/macro/calendar-data";
import { nextMajorRelease, releaseTimestamp } from "@/lib/macro/release-schedule";

describe("next major release", () => {
  const events = generateCalendarEvents(new Date("2026-11-17T12:00:00Z")).reverse();

  it("advances at the scheduled second, regardless of array order", () => {
    const release = Date.parse("2026-11-17T13:30:00Z");
    expect(nextMajorRelease(events, release - 1)?.event.id).toBe("cpi-release");
    expect(nextMajorRelease(events, release)?.event.id).toBe("retail-sales-release");
    expect(nextMajorRelease(events, release + 1)?.event.id).toBe("retail-sales-release");
  });

  it("skips minor releases, crosses weeks and handles an exhausted schedule", () => {
    expect(nextMajorRelease(events, Date.parse("2026-11-18T13:30Z"))?.event.id).toBe("fomc-decision");
    expect(nextMajorRelease(events, Date.parse("2026-11-27T13:30Z"))).toBeUndefined();
    expect(nextMajorRelease([], 0)).toBeUndefined();
  });

  it("uses Eastern daylight time and preserves seconds", () => {
    expect(releaseTimestamp("2026-07-31", "23:15:27")).toBe(Date.parse("2026-08-01T03:15:27Z"));
  });

  it("rolls the sample schedule on Monday in New York", () => {
    expect(generateCalendarEvents(new Date("2026-11-23T04:59:59Z"))[0].releaseDate).toBe("2026-11-17");
    expect(generateCalendarEvents(new Date("2026-11-23T05:00:00Z"))[0].releaseDate).toBe("2026-11-24");
  });
});

describe("Calendar Date & UTC+7 Time Formatting", () => {
  it("should format specific date with weekday correctly", () => {
    const formatted = formatSpecificDate("2026-11-17");
    expect(formatted).toContain("Nov 17, 2026");
    expect(formatted).toContain("Tue");
  });

  it("should convert US Eastern 08:30:00 to 20:30 UTC+7 on the same calendar day", () => {
    const res = formatCalendarEventDateTime("2026-11-17", "08:30:00", "UTC+7");
    expect(res.specificDate).toContain("Nov 17, 2026");
    expect(res.specificDate).toContain("Tue");
    expect(res.timeString).toBe("20:30 UTC+7");
    expect(res.secondaryTime).toBe("08:30 ET");
    expect(res.fullDisplay).toContain("Tue, Nov 17, 2026 • 20:30 UTC+7 (08:30 ET)");
  });

  it("should properly roll over FOMC 14:00:00 ET to 02:00 UTC+7 on the NEXT day", () => {
    // FOMC is Wednesday 14:00:00 ET -> in UTC+7 it is 02:00:00 Thursday morning!
    const res = formatCalendarEventDateTime("2026-11-18", "14:00:00", "UTC+7");
    expect(res.specificDate).toContain("Nov 19, 2026");
    expect(res.specificDate).toContain("Thu");
    expect(res.timeString).toBe("02:00 UTC+7");
    expect(res.secondaryTime).toBe("14:00 ET");
  });

  it("should format with ET as primary when timezone is set to ET", () => {
    const res = formatCalendarEventDateTime("2026-11-17", "08:30:00", "ET");
    expect(res.timeString).toBe("08:30 ET");
    expect(res.secondaryTime).toBe("20:30 UTC+7");
  });
});
