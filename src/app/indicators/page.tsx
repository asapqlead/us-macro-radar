"use client";

import React, { useMemo, useState } from "react";
import { useReport } from "@/components/ui/useReport";
import {
  Activity,
  ChevronDown,
  ExternalLink,
  Search,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { TimeSeriesChart, type TimeRange } from "@/components/ui/TimeSeriesChart";
import { FRED_SERIES_REGISTRY } from "@/config/fred-series";
import { MetricSummary } from "@/types/macro";
import { cn, formatDate, formatMetricValue } from "@/lib/utils";

type TransformType = "lin" | "chg" | "pc1";

export default function IndicatorsPage() {
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>("T10Y2Y");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [range, setRange] = useState<TimeRange>("5Y");
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerButton = React.useRef<HTMLButtonElement>(null);
  const searchField = React.useRef<HTMLInputElement>(null);
  const [transformation, setTransformation] = useState<TransformType>("lin");

  function closePicker() {
    setPickerOpen(false);
    pickerButton.current?.focus();
  }

  React.useEffect(() => {
    if (pickerOpen) {
      searchField.current?.focus({ preventScroll: true });
      pickerButton.current?.scrollIntoView({ block: "nearest" });
    }
  }, [pickerOpen]);

  // Fetch the selected series with dynamic transformation
  const { report: metricSummary, header, feedback } = useReport<MetricSummary>(
    `/api/fred/series/${selectedSeriesId}?units=${transformation}`, "this indicator",
    { revalidateOnFocus: false, dedupingInterval: 30000 }
  );

  const allConfigs = useMemo(() => Object.values(FRED_SERIES_REGISTRY), []);

  // Filter series library list
  const filteredConfigs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allConfigs.filter((cfg) => {
      const matchesCategory =
        categoryFilter === "all" || cfg.category === categoryFilter;
      const matchesQuery =
        cfg.name.toLowerCase().includes(query) ||
        cfg.id.toLowerCase().includes(query) ||
        cfg.shortName.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [allConfigs, categoryFilter, searchQuery]);

  const currentConfig =
    metricSummary?.config || FRED_SERIES_REGISTRY[selectedSeriesId];

  // Calculate historical min and max
  const { minVal, maxVal } = useMemo(() => {
    if (!metricSummary?.history || metricSummary.history.length === 0) {
      return { minVal: null, maxVal: null };
    }
    const vals = metricSummary.history.map((h) => h.value);
    return {
      minVal: Math.min(...vals),
      maxVal: Math.max(...vals),
    };
  }, [metricSummary]);

  const categories: { label: string; value: string }[] = [
    { label: "All Indicators", value: "all" },
    { label: "Growth", value: "growth" },
    { label: "Inflation", value: "inflation" },
    { label: "Labor", value: "labor" },
    { label: "Policy & Rates", value: "policy" },
    { label: "Financial Conditions", value: "financial_conditions" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-blue-600 selection:text-white transition-colors">
      <Header {...header} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="report-heading"><Activity /> Indicators</h1>
          <button type="button" ref={pickerButton} aria-expanded={pickerOpen} aria-controls="picker"
            onClick={() => setPickerOpen(!pickerOpen)}
            className="flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-medium lg:hidden dark:border-zinc-700">
            Change indicator <ChevronDown size={15} />
          </button>
        </div>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div id="picker" onKeyDown={event => {
            if (pickerOpen && event.key === "Escape") closePicker();
          }} className={cn("space-y-4 rounded-xl border border-zinc-200 bg-white p-4 lg:col-span-4 lg:block dark:border-zinc-800 dark:bg-zinc-950", !pickerOpen && "hidden")}>
            <label htmlFor="series-query" className="mb-2 block text-sm font-medium">Search by name or series ID</label>
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
              <input
                type="search" id="series-query" ref={searchField}
                placeholder="CPI or CPIAUCSL"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-9 pr-4 py-2 text-base lg:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-white dark:placeholder-zinc-500"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  aria-pressed={categoryFilter === cat.value}
                  onClick={() => setCategoryFilter(cat.value)}
                  className={cn(
                    "rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                    categoryFilter === cat.value
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-200"
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* List of Indicators */}
            <div className="max-h-[42dvh] lg:max-h-[60dvh] overflow-y-auto space-y-1.5 pr-1 divide-y divide-zinc-100 dark:divide-zinc-900">
              {filteredConfigs.length === 0 && (
                <p role="status" className="py-4 text-sm">
                  No matching indicators.
                  <button type="button" className="ml-2 underline" onClick={() => {
                    setCategoryFilter("all");
                    setSearchQuery("");
                    searchField.current?.focus();
                  }}>Clear filters</button>
                </p>
              )}
              {filteredConfigs.map((cfg) => {
                const isSelected = cfg.id === selectedSeriesId;
                return (
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    key={cfg.id}
                    onClick={() => {
                      setSelectedSeriesId(cfg.id);
                      if (pickerOpen) closePicker();
                    }}
                    className={cn(
                      "w-full p-3 rounded-lg cursor-pointer transition-colors flex flex-col gap-1 text-left",
                      isSelected
                        ? "bg-blue-50/70 border border-blue-500/40 shadow-xs dark:bg-zinc-800/90 dark:border-blue-500/50"
                        : "hover:bg-zinc-50/80 border border-transparent dark:hover:bg-zinc-900/60"
                    )}
                  >
                    <span className="text-sm font-medium">{cfg.name}</span>
                    <span className="text-xs text-zinc-600 dark:text-zinc-400">{cfg.id} · {cfg.frequency}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Time Series Deep-Dive & Transformation Matrix (8 cols) */}
          <div className="min-w-0 lg:col-span-8 space-y-6">
            {/* Header with Title and Transformation Toggles */}
            <div className="rounded-xl border border-zinc-200 bg-white p-3 sm:p-5 space-y-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-950/80">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-zinc-200/80 dark:border-zinc-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 dark:text-blue-400 dark:bg-blue-500/10 dark:border-blue-500/20 px-2 py-0.5 rounded">
                      {currentConfig.id}
                    </span>
                    <span className="text-xs text-zinc-300 dark:text-zinc-500">•</span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {currentConfig.source}
                    </span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-zinc-950 dark:text-white tracking-tight">
                    {currentConfig.name}
                  </h2>
                </div>

                {/* Transformation Toggle Buttons */}
                <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 border border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800 max-w-full shrink-0 self-start xl:self-auto">
                  <button
                    aria-pressed={transformation === "lin"}
                    onClick={() => setTransformation("lin")}
                    className={cn(
                      "rounded px-2 py-2 text-xs font-medium transition-colors",
                      transformation === "lin"
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                    )}
                  >
                    Level
                  </button>
                  <button
                    aria-pressed={transformation === "chg"}
                    onClick={() => setTransformation("chg")}
                    className={cn(
                      "rounded px-2 py-2 text-xs font-medium transition-colors",
                      transformation === "chg"
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                    )}
                  >
                    Period Δ
                  </button>
                  <button
                    aria-pressed={transformation === "pc1"}
                    onClick={() => setTransformation("pc1")}
                    className={cn(
                      "rounded px-2 py-2 text-xs font-medium transition-colors",
                      transformation === "pc1"
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                    )}
                  >
                    YoY %
                  </button>
                </div>
              </div>

              {feedback}
              {metricSummary && (metricSummary.history.length === 0 ? (
                <p role="status" className="py-4 text-sm">No observations for this series and transformation.</p>
              ) : (
                <>
                  {/* Statistics Strip: Latest, Min, Max, Benchmark */}
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 py-1">
                    <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 p-3 border border-zinc-200 dark:border-zinc-800/80">
                      <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase tracking-wider block">
                        Latest Observation
                      </span>
                      <span className="break-words text-base font-bold font-mono text-zinc-950 dark:text-white mt-0.5 block">
                        {formatMetricValue(
                          metricSummary.latestValue,
                          currentConfig.units,
                          currentConfig.precision ?? 2
                        )}
                      </span>
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        {formatDate(metricSummary.latestDate)}
                      </span>
                    </div>

                    <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 p-3 border border-zinc-200 dark:border-zinc-800/80">
                      <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase tracking-wider block">
                        Historical Range Min
                      </span>
                      <span className="break-words text-base font-bold font-mono text-rose-700 dark:text-rose-400 mt-0.5 block">
                        {minVal !== null
                          ? formatMetricValue(
                              minVal,
                              currentConfig.units,
                              currentConfig.precision ?? 2
                            )
                          : "N/A"}
                      </span>
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">Sample minimum</span>
                    </div>

                    <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 p-3 border border-zinc-200 dark:border-zinc-800/80">
                      <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase tracking-wider block">
                        Historical Range Max
                      </span>
                      <span className="break-words text-base font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5 block">
                        {maxVal !== null
                          ? formatMetricValue(
                              maxVal,
                              currentConfig.units,
                              currentConfig.precision ?? 2
                            )
                          : "N/A"}
                      </span>
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">Sample maximum</span>
                    </div>

                    <div data-status={metricSummary.latestValue === null ? undefined : metricSummary.status}
                      className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 p-3 border border-zinc-200 dark:border-zinc-800/80">
                      <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase tracking-wider block">
                        Status Assessment
                      </span>
                      <span className="status-label text-base font-bold capitalize mt-0.5 block">
                        {metricSummary.status}
                      </span>
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        {currentConfig.frequency} frequency
                      </span>
                    </div>
                  </div>

                  {/* Time Series Recharts Component */}
                  <TimeSeriesChart
                    data={metricSummary.history}
                    config={currentConfig}
                    range={range}
                    onRangeChange={setRange}
                    showTitle={false}
                    className="border-0 p-0 shadow-none"
                    height={280}
                  />

                </>
              ))}

              {/* Why this indicator matters */}
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50 p-4 space-y-1.5">
                <h4 className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Why This Macro Indicator Matters
                </h4>
                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {currentConfig.description}
                </p>
                <div className="pt-2 flex flex-wrap gap-2 items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-400 border-t border-zinc-200/60 dark:border-zinc-800/60">
                  <span>
                    St. Louis Fed Source ID: <strong className="text-zinc-700 dark:text-zinc-300">{currentConfig.id}</strong>
                  </span>
                  <a
                    href={`https://fred.stlouisfed.org/series/${currentConfig.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 underline"
                  >
                    View Official FRED Series <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
