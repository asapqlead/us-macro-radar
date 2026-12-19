import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SidebarProvider } from "@/components/layout/SidebarContext";
import Dashboard from "@/app/page";
import Calendar from "@/app/calendar/page";
import Brief from "@/app/brief/page";
import Indicators from "@/app/indicators/page";
import Regime from "@/app/regime/page";
import { GET as getBrief } from "@/app/api/brief/route";
import { GET as getCalendar } from "@/app/api/calendar/route";
import { GET as getDashboard } from "@/app/api/fred/dashboard/route";

const { searchParams } = vi.hoisted(() => ({ searchParams: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useSearchParams: () => searchParams }));

function render(page: React.ReactElement, fallback: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    <SWRConfig value={{ provider: () => new Map(), fallback, revalidateOnMount: Object.keys(fallback).length === 0 }}>
      <SidebarProvider>{page}</SidebarProvider>
    </SWRConfig>
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  searchParams.delete("event");
  searchParams.delete("date");
});

describe("visible data sources", () => {
  it.each([Dashboard, Calendar, Brief, Indicators, Regime])(
    "identifies pending data on direct entry to %s",
    (Page) => {
      const html = render(<Page />);
      expect(html).toContain("Loading data…");
      expect(html).not.toContain("Live FRED");
    }
  );

  it("labels generated release forecasts and the sample brief", async () => {
    const calendar = await (await getCalendar()).json();
    const brief = await (await getBrief()).json();
    expect(calendar.metadata.isMock).toBe(true);
    expect(brief.metadata.isMock).toBe(true);
    expect(render(<Calendar />, { "/api/calendar": calendar })).toContain(">Sample calendar</span>");
    const html = render(<Brief />, { "/api/brief": brief });
    expect(html).toContain(">Sample brief</span>");
    expect(html).toContain("Sample calendar releases");
  });

  it("keeps sample release provenance visible with either indicator source", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-20T19:00:00Z"));
    vi.stubEnv("FRED_API_KEY", "");
    const dashboard = await (await getDashboard()).json();
    const calendar = await (await getCalendar()).json();
    expect(dashboard.metadata.isMock).toBe(true);
    for (const isMock of [true, false]) {
      const html = render(<Dashboard />, {
        "/api/fred/dashboard": {
          ...dashboard,
          metadata: { ...dashboard.metadata, isMock },
          data: { ...dashboard.data, isMockData: isMock },
        },
        "/api/calendar": calendar,
      });
      expect(html).toContain(isMock ? ">Sample indicators</span>" : ">Live FRED</span>");
      expect(html).toContain("Sample calendar · Next release");
      expect(html).toContain("/calendar?event=fomc-decision&amp;date=2026-11-25");
    }
    searchParams.set("event", "fomc-decision");
    searchParams.set("date", "2026-11-25");
    const event = calendar.data.events.find((e: { id: string }) => e.id === "fomc-decision");
    const html = render(<Calendar />, { "/api/calendar": calendar });
    expect(html).toContain(event.baseScenario.outcome);
    expect(html).not.toContain(calendar.data.events[0].title);

    searchParams.set("date", "2026-11-18");
    expect(render(<Calendar />, { "/api/calendar": calendar })).toContain("no longer on the sample calendar");
  });
});
