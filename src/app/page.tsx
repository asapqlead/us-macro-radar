"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChartNoAxesColumn, ChevronDown, Clock3, FileText, Pin, Plus, Radio, SlidersHorizontal } from "lucide-react";
import { RegimeParticles } from "@/components/macro/RegimeParticles";
import { CategorySummary } from "@/components/macro/CategorySummary";
import { ModalDialog } from "@/components/layout/ModalDialog";
import { Header } from "@/components/layout/Header";
import { MetricCard, MetricHistory, metricValue } from "@/components/ui/MetricCard";
import { useReport } from "@/components/ui/useReport";
import { TraderBarometer } from "@/components/macro/TraderBarometer";
import { CATEGORY_PANEL_CONFIG, FRED_SERIES_REGISTRY } from "@/config/fred-series";
import type { CalendarResponse, DashboardResponse, MacroCategory, MetricSummary } from "@/types/macro";
import {
  calculateCommoditiesBarometer,
  calculateEquitiesBarometer,
  calculateRealYield,
  createRealYieldMetricSummary,
  getSeriesForLens,
  type TraderLens,
} from "@/lib/macro/trader-signals";
import { nextMajorRelease } from "@/lib/macro/release-schedule";
import { formatCalendarEventDateTime, formatSpecificDate } from "@/lib/utils";

const PIN_KEY = "macro_radar_pinned_series";
const suggestions = ["REAL_YIELD_10Y", "DGS10", "DTWEXBGS", "BAMLH0A0HYM2", "VIXCLS", "T10Y2Y"];
const categories = Object.keys(CATEGORY_PANEL_CONFIG) as MacroCategory[];
const growth = { Accelerating: "picking up", Slowing: "slowing", Trend: "near its usual pace" };
const inflation = { Rising: "rising", Falling: "falling", Sticky: "proving persistent" };
const grid = "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3";

function NextRelease({ calendar }: { calendar: CalendarResponse }) {
  const [now, setNow] = useState(() => Date.now());
  const release = nextMajorRelease(calendar.events, now);
  const instant = release?.instant;

  useEffect(() => {
    if (instant === undefined) return;
    const update = () => setNow(Date.now());
    const timer = window.setTimeout(update, Math.max(0, instant - Date.now()));
    window.addEventListener("focus", update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", update);
    };
  }, [instant]);

  if (!release) return <p className="text-sm">No upcoming major releases in the sample calendar.</p>;
  const { event } = release;
  const dt = formatCalendarEventDateTime(event.releaseDate, event.releaseTime);
  return (
    <>
      <p className="eyebrow flex items-center gap-2">
        <CalendarDays size={16} className="text-blue-700 dark:text-blue-400" /> Sample calendar · Next release
      </p>
      <div className="my-4">
        <h2 className="text-xl font-semibold leading-tight tracking-tight">{event.title}</h2>
        <p className="mt-2 flex items-center gap-2 text-[13px] text-zinc-600 dark:text-zinc-400">
          <Clock3 size={14} /> {dt.specificDate} · {dt.timeString}
        </p>
      </div>
      <dl className="mb-4 grid grid-cols-2 gap-3 border-y border-zinc-200 py-3 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        <div><dt>Expected</dt><dd className="mt-1 tabular-nums text-base font-medium text-foreground">{event.consensus}</dd></div>
        <div><dt>Previous</dt><dd className="mt-1 tabular-nums text-base font-medium text-foreground">{event.previous}</dd></div>
      </dl>
      <Link href={{ pathname: "/calendar", query: { event: event.id, date: event.releaseDate } }}
        className="action-link mt-auto inline-flex w-fit items-center gap-2 text-sm font-medium text-blue-700 dark:text-blue-400">
        View release scenarios <ArrowRight size={15} />
      </Link>
    </>
  );
}

function RegimeOverview({ regime, metrics }: {
  regime: DashboardResponse["regime"];
  metrics: Record<string, MetricSummary>;
}) {
  const signal = regime.supportingIndicators.find(item => metrics[item.seriesId]?.latestDate);
  const observation = signal ? metrics[signal.seriesId] : Object.values(metrics).find(
    metric => metric.latestDate && metric.latestValue !== null
  );
  return (
    <>
      <RegimeParticles />
      <div className="regime-content relative flex flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-3">
          <span className="eyebrow flex items-center gap-2"><Radio size={17} />Current macro regime</span>
          <span className="confidence"><ChartNoAxesColumn size={14} />{regime.confidenceScore}% confidence</span>
        </div>
        <h1 className="mb-1.5 mt-5 text-[clamp(1.8rem,2.65vw,2.625rem)] font-semibold leading-[1.1] tracking-[-0.03em]">{regime.title}</h1>
        <p className="text-[15px]">Growth is {growth[regime.growthState]} and inflation is {inflation[regime.inflationState]}.</p>
        {observation && (
          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-zinc-300">
            <strong className="font-medium text-white">{signal?.name ?? observation.name} · {signal?.latestValue ?? metricValue(observation, observation.latestValue)}</strong>
            {" "}on {formatSpecificDate(observation.latestDate)}. {signal?.detail ?? observation.interpretation}
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
          <Link className="regime-link action-link" href="/regime">Regime details <ArrowRight size={15} /></Link>
          <Link className="regime-link" href="/brief"><FileText size={15} /> Weekly brief</Link>
        </div>
      </div>
    </>
  );
}

function readPins(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(PIN_KEY) ?? "[]");
    const ids = Array.isArray(saved) ? saved.filter(id => typeof id === "string" && id.length > 0) : [];
    return [...new Set<string>(ids)];
  } catch {
    return [];
  }
}

function useWatchlist() {
  const [pins, setPins] = useState(readPins);
  const watchlist = useRef<HTMLElement>(null);
  const anchor = useRef<{ button: HTMLButtonElement; top: number; index: number } | null>(null);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    const syncPins = (event: StorageEvent) => {
      if (event.key === PIN_KEY || event.key === null) setPins(readPins());
    };
    window.addEventListener("storage", syncPins);
    return () => window.removeEventListener("storage", syncPins);
  }, []);

  // Adding a watchlist row above a focused card can move it off screen.
  useLayoutEffect(() => {
    const target = anchor.current;
    anchor.current = null;
    if (target?.button.isConnected) {
      window.scrollBy(0, target.button.getBoundingClientRect().top - target.top);
    } else if (target && watchlist.current) {
      const remaining = watchlist.current.querySelectorAll<HTMLButtonElement>("[data-watchlist-items] button:not([aria-haspopup])");
      const next = remaining[Math.min(target.index, remaining.length - 1)];
      (next ?? watchlist.current.querySelector("summary"))?.focus();
    }
  }, [pins]);

  function togglePin(id: string, button: HTMLButtonElement) {
    anchor.current = { button, index: pins.indexOf(id), top: button.getBoundingClientRect().top };
    const next = pins.includes(id) ? pins.filter(pin => pin !== id) : [...pins, id];
    setPins(next);
    try {
      localStorage.setItem(PIN_KEY, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }
  return { pins, togglePin, storageError, watchlist };
}

export default function DashboardPage() {
  const { report, header, feedback } = useReport<DashboardResponse>(
    "/api/fred/dashboard", "the dashboard", { revalidateOnFocus: false, dedupingInterval: 60000 }
  );
  const calendar = useReport<CalendarResponse>(
    "/api/calendar", "the release calendar", { refreshInterval: 3_600_000, dedupingInterval: 120000 }
  );
  const { pins, togglePin, storageError, watchlist } = useWatchlist();
  const [lens, setLens] = useState<TraderLens>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const metrics = useMemo(() => {
    const result: Record<string, MetricSummary> = Object.create(null);
    if (!report) return result;
    for (const panel of Object.values(report.panels)) {
      for (const metric of panel.metrics) result[metric.seriesId] = metric;
    }
    const yieldData = calculateRealYield(result);
    if (yieldData) result.REAL_YIELD_10Y = createRealYieldMetricSummary(yieldData, report.lastUpdated);
    return result;
  }, [report]);
  const hasData = Object.values(metrics).some(metric => metric.latestValue !== null);
  const selected = selectedId ? metrics[selectedId] : undefined;

  function renderCard(id: string) {
    const metric = metrics[id];
    if (!metric) return null;
    return (
      <MetricCard key={id} summary={metric} isPinned={pins.includes(id)}
        onTogglePin={event => togglePin(id, event.currentTarget)}
        onClick={() => setSelectedId(id)} />
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header {...header} isRefreshing={header.isRefreshing || calendar.header.isRefreshing}
        onRefresh={() => {
          header.onRefresh();
          calendar.header.onRefresh();
        }} />
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr] xl:grid-cols-[1.65fr_1fr]">
          <div className="regime-card relative flex min-w-0 flex-col overflow-hidden rounded-2xl p-5 sm:p-6 lg:p-5 xl:p-6">
            {feedback}
            {report && (hasData
              ? <RegimeOverview regime={report.regime} metrics={metrics} />
              : <p role="status">No indicator observations are available.</p>)}
          </div>
          <div className="panel release-card flex min-w-0 flex-col p-5 sm:p-6 lg:p-4 xl:p-6">
            {calendar.feedback}
            {calendar.report && <NextRelease calendar={calendar.report} />}
          </div>
        </section>

        {hasData && (
          <section ref={watchlist} aria-label="Watchlist" className="panel watchlist">
            <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
              <Pin size={17} className="text-blue-600 dark:text-blue-400" /> Watchlist
            </h2>
            {storageError && <p role="alert" className="text-sm">Changes are visible here, but this browser couldn’t save them.</p>}
            {pins.length ? (
              <div data-watchlist-items className={grid}>
                {pins.map(id => Object.hasOwn(metrics, id) ? renderCard(id) : (
                  <div key={id} className="rounded-xl border border-zinc-300 p-4 text-sm dark:border-zinc-800">
                    {FRED_SERIES_REGISTRY[id]?.name ?? id} is unavailable.
                    <button type="button" className="ml-2 underline" onClick={event => togglePin(id, event.currentTarget)}>Unpin</button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Pin an indicator to follow it here.</p>
            )}
            <details className="text-sm">
              <summary className="flex w-fit cursor-pointer items-center gap-1.5 rounded py-2 text-[13px] font-medium text-blue-700 dark:text-blue-400">
                Suggested indicators <ChevronDown size={16} className="chevron" />
              </summary>
              <div className="mt-2 flex flex-wrap gap-2">
                {suggestions.filter(id => metrics[id]).map(id => {
                  const pinned = pins.includes(id);
                  const Icon = pinned ? Pin : Plus;
                  return (
                    <button key={id} type="button" aria-pressed={pinned}
                      aria-label={`Pin ${metrics[id].name} to watchlist`}
                      onClick={event => togglePin(id, event.currentTarget)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-zinc-300 px-3 aria-pressed:border-blue-500 aria-pressed:text-blue-700 dark:border-zinc-700 dark:aria-pressed:text-blue-400">
                      <Icon size={16} /> {metrics[id].name}
                    </button>
                  );
                })}
              </div>
            </details>
          </section>
        )}

        {hasData && (
          <section className="space-y-3" aria-label="Indicators">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold tracking-tight">Indicators</h2>
              <label className="panel relative flex items-center text-[13px] font-medium">
                <SlidersHorizontal className="pointer-events-none absolute left-3" size={15} />
                <select aria-label="Asset lens" value={lens} onChange={event => setLens(event.target.value as TraderLens)}
                  className="cursor-pointer appearance-none rounded-xl bg-white py-2 pr-9 pl-9 dark:bg-zinc-950">
                  <option value="all">All categories</option>
                  <option value="commodities">Commodities</option>
                  <option value="equities">Equities</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3" size={15} />
              </label>
            </div>
            {lens === "all" ? (
              <div className="grid grid-cols-1 gap-3">
                {categories.map(key => {
                  const panel = report?.panels[key];
                  const ids = panel?.metrics.map(metric => metric.seriesId) ?? [];
                  if (key === "policy" && metrics.REAL_YIELD_10Y && !ids.includes("REAL_YIELD_10Y")) ids.unshift("REAL_YIELD_10Y");
                  return (
                    <details key={key} className="panel overflow-clip">
                      <CategorySummary category={key} panel={panel} />
                      <div className="space-y-3 bg-background p-4">
                        <p className="text-sm">{ids.length ? panel?.statusSummary : "No observations in this category."}</p>
                        <div className={grid}>{ids.map(renderCard)}</div>
                      </div>
                    </details>
                  );
                })}
              </div>
            ) : (
              <>
                <TraderBarometer lens={lens}
                  commoditiesBarometer={calculateCommoditiesBarometer(metrics)}
                  equitiesBarometer={calculateEquitiesBarometer(metrics)}
                  selectedSeriesId={selectedId ?? ""} onSelectSeries={setSelectedId} />
                <div className={grid}>{getSeriesForLens(lens, Object.keys(metrics)).map(renderCard)}</div>
              </>
            )}
          </section>
        )}
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          US Macro Radar provides economic research for informational purposes. Scenarios are illustrative and do not constitute personal investment advice.
        </p>
        {selected && <MetricHistory key={selected.seriesId} metric={selected} onClose={() => setSelectedId(null)} />}
        {selectedId && !selected && (
          <ModalDialog aria-label="History unavailable" onDismiss={() => setSelectedId(null)}
            className="m-auto rounded-xl bg-white p-5 text-sm text-zinc-900 backdrop:bg-black/50 dark:bg-zinc-950 dark:text-white">
            History unavailable for {selectedId}.
            <button className="ml-2 underline" onClick={() => setSelectedId(null)}>Dismiss</button>
          </ModalDialog>
        )}
      </main>
    </div>
  );
}
