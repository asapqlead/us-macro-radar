"use client";

import React, { useMemo, useState } from "react";
import { useReport } from "@/components/ui/useReport";
import { useSearchParams } from "next/navigation";
import { CalendarDays, ChevronDown, SlidersHorizontal } from "lucide-react";
import { ReleaseScenarios } from "@/components/macro/ReleaseScenarios";
import { Header } from "@/components/layout/Header";
import { CalendarResponse } from "@/types/macro";
import { cn, formatCalendarEventDateTime } from "@/lib/utils";
import { releaseTimestamp, releaseWeekStart } from "@/lib/macro/release-schedule";
import { isSameWeek, parseISO, addWeeks } from "date-fns";

export default function CalendarPage() {
  return (
    <React.Suspense fallback={<CalendarView />}>
      <LinkedCalendar />
    </React.Suspense>
  );
}

function LinkedCalendar() {
  const params = useSearchParams();
  const occurrence = params.get("event");
  const date = params.get("date");
  return <CalendarView key={JSON.stringify([occurrence, date])} eventId={occurrence} date={date} />;
}

function CalendarView({ eventId, date }: { eventId?: string | null; date?: string | null }) {
  const { report: calendar, header, feedback } = useReport<CalendarResponse>(
    "/api/calendar", "the economic calendar"
  );

  const [chosenTab, setActiveTab] = useState<"this_week" | "next_week">();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [majorOnly, setMajorOnly] = useState<boolean>(false);
  const [selectedAsset, setSelectedAsset] = useState<string>("All");
  const [expandedEventId, setExpandedEventId] = useState<string | null>();
  const [timezone, setTimezone] = useState<"UTC+7" | "ET">("UTC+7");

  const linkedEvent = calendar?.events.find(event => event.id === eventId && event.releaseDate === date);
  const releaseRef = React.useRef<HTMLButtonElement>(null);
  const linkedDate = linkedEvent?.releaseDate;
  React.useEffect(() => {
    if (!linkedDate) return;
    releaseRef.current?.focus({ preventScroll: true });
    releaseRef.current?.scrollIntoView({ block: "start" });
  }, [linkedDate]);
  const weekStart = useMemo(() => calendar && releaseWeekStart(new Date(calendar.lastUpdated)), [calendar]);
  const activeTab = chosenTab ?? (linkedDate && weekStart && parseISO(linkedDate) >= addWeeks(weekStart, 1)
    ? "next_week" : "this_week");
  const openId = expandedEventId === undefined ? linkedEvent?.id : expandedEventId;
  const weekEvents = useMemo(() => {
    if (!calendar || !weekStart) return [];
    const targetWeek = activeTab === "this_week" ? weekStart : addWeeks(weekStart, 1);
    return calendar.events
      .filter(event => isSameWeek(parseISO(event.releaseDate), targetWeek, { weekStartsOn: 1 }))
      .sort((a, b) => releaseTimestamp(a.releaseDate, a.releaseTime) - releaseTimestamp(b.releaseDate, b.releaseTime));
  }, [calendar, weekStart, activeTab]);

  const filteredEvents = weekEvents.filter(event =>
    (!majorOnly || event.isMajor) &&
    (selectedAsset === "All" || event.affectedAssets.some(asset => asset === selectedAsset))
  );
  const filterCount = Number(majorOnly) + Number(selectedAsset !== "All");
  const otherWeek = activeTab === "this_week" ? "next_week" : "this_week";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header {...header} sampleLabel="Sample calendar" />
      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <h1 className="report-heading"><CalendarDays /> Economic calendar</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Release dates, forecasts and scenarios are examples. Weeks start Monday in US Eastern time.</p>
        </div>
        <div className="sticky top-14 z-20 space-y-3 bg-background py-2 sm:top-16">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-lg bg-zinc-200/70 p-1 dark:bg-zinc-900">
              {(["this_week", "next_week"] as const).map(week => (
                <button type="button" key={week} aria-pressed={activeTab === week}
                  onClick={() => setActiveTab(week)}
                  className="rounded-md px-2 py-2 text-xs font-medium aria-pressed:bg-blue-600 aria-pressed:text-white sm:px-4 sm:text-sm">
                  {week === "this_week" ? "This week" : "Next week"}
                </button>
              ))}
            </div>
            <button type="button" aria-controls="calendar-filters" aria-expanded={filtersOpen}
              className="flex items-center gap-1 rounded-lg border border-zinc-300 px-2 py-2.5 text-xs lg:hidden dark:border-zinc-700"
              onClick={() => setFiltersOpen(!filtersOpen)}>
              <SlidersHorizontal size={14} /> Filters {filterCount > 0 && `(${filterCount})`}
            </button>
            <div id="calendar-filters" className={cn("w-full flex-wrap items-center gap-3 text-sm lg:flex lg:w-auto", filtersOpen ? "flex" : "hidden")}>
              <select aria-label="Timezone" value={timezone}
                onChange={event => setTimezone(event.target.value === "ET" ? "ET" : "UTC+7")}
                className="rounded-lg border border-zinc-300 bg-white p-2 dark:border-zinc-700 dark:bg-zinc-950">
                <option value="UTC+7">UTC+7</option>
                <option value="ET">US Eastern (ET)</option>
              </select>
              <select aria-label="Asset impact" value={selectedAsset}
                onChange={event => setSelectedAsset(event.target.value)}
                className="rounded-lg border border-zinc-300 bg-white p-2 dark:border-zinc-700 dark:bg-zinc-950">
                <option value="All">All assets</option>
                {["Equities", "Treasuries", "US Dollar", "Commodities"].map(asset => <option key={asset}>{asset}</option>)}
              </select>
              <label className="flex items-center gap-2 py-2">
                <input type="checkbox" checked={majorOnly} onChange={event => setMajorOnly(event.target.checked)} />
                Major events only
              </label>
            </div>
          </div>
        </div>
        {feedback}
        {eventId && calendar && !linkedEvent && (
          <p role="status" className="text-sm">That release is no longer on the sample calendar.</p>
        )}
        {calendar && weekEvents.length === 0 && (
          <p role="status" className="py-5 text-sm">
            No releases scheduled for the selected week.
            <button type="button" className="ml-2 underline" onClick={() => setActiveTab(otherWeek)}>
              {otherWeek === "next_week" ? "View next week" : "View this week"}
            </button>
          </p>
        )}
        {weekEvents.length > 0 && filteredEvents.length === 0 && (
          <p role="status" className="py-5 text-sm">
            No releases match these filters.
            <button type="button" className="ml-2 underline" onClick={() => {
              setMajorOnly(false);
              setSelectedAsset("All");
            }}>Clear filters</button>
          </p>
        )}
        {filteredEvents.length > 0 && (
          <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
            {filteredEvents.map(event => {
              const isExpanded = openId === event.id;
              const dt = formatCalendarEventDateTime(event.releaseDate, event.releaseTime, timezone);
              return (
                <div key={event.id}>
                  <h2>
                    <button ref={event === linkedEvent ? releaseRef : undefined} type="button" aria-expanded={isExpanded}
                      aria-controls={isExpanded ? `scenarios-${event.id}` : undefined}
                      onClick={() => setExpandedEventId(isExpanded ? null : event.id)}
                      className="grid w-full scroll-mt-36 cursor-pointer grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-1 rounded-xl p-4 text-left hover:bg-zinc-50 lg:grid-cols-[11rem_1fr_auto_auto] dark:hover:bg-zinc-900">
                      <span className="text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                        {dt.specificDate} <strong className="block font-mono text-[13px] font-medium text-zinc-900 dark:text-white">{dt.timeString}</strong>
                      </span>
                      <span className="col-span-3 row-start-2 text-sm font-semibold lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:text-base">{event.title}</span>
                      <span className={cn("category-status", event.importance === "High" && "text-amber-800! dark:text-amber-400!")}>{event.importance} impact</span>
                      <ChevronDown size={18} className="chevron" />
                    </button>
                  </h2>
                  {isExpanded && (
                    <div id={`scenarios-${event.id}`} className="space-y-3 px-4 pb-4">
                      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        <span>Consensus <strong>{event.consensus}</strong></span>
                        <span>Previous <strong>{event.previous}</strong></span>
                        {event.actual && <span>Actual <strong>{event.actual}</strong></span>}
                        <span>{event.period} · {event.seriesId}</span>
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">{event.affectedAssets.join(" · ")}</p>
                      <h3 className="font-semibold">Release scenarios</h3>
                      <ReleaseScenarios event={event} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
