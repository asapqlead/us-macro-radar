import React from "react";
import { AlertTriangle, ArrowRight, Minus, Pin, TrendingDown, TrendingUp, X } from "lucide-react";
import type { MetricSummary } from "@/types/macro";
import { cn, formatSpecificDate } from "@/lib/utils";
import { ModalDialog } from "@/components/layout/ModalDialog";
import { TimeSeriesChart } from "./TimeSeriesChart";

const statusIcons = { improving: TrendingUp, stable: Minus, deteriorating: TrendingDown };

export function metricValue(metric: MetricSummary, value: number | null, change = false) {
  if (value === null) return "Unavailable";
  const { units, precision = 2 } = metric.config;
  const amount = value.toLocaleString("en-US", {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
    signDisplay: change ? "exceptZero" : "auto",
  });
  if (units === "%") return change ? `${amount} percentage points` : `${amount}%`;
  return `${amount} ${units}`;
}

function valueBasis(metric: MetricSummary) {
  if (metric.config.defaultFredUnits === "pc1") return "year over year";
  if (metric.config.defaultFredUnits === "chg") return "monthly change";
  return "";
}

function comparison(value: number | null) {
  if (value === null) return "Unavailable";
  return value.toLocaleString("en-US", { maximumFractionDigits: 2, signDisplay: "exceptZero" }) + "%";
}

interface MetricCardProps {
  summary: MetricSummary;
  isPinned: boolean;
  onTogglePin: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onClick: () => void;
}

export function MetricCard({ summary, isPinned, onTogglePin, onClick }: MetricCardProps) {
  const { config, latestValue, latestDate, changePeriod, priorDate, status } = summary;
  const inverted = config.isInversionWarning && latestValue !== null && latestValue < (config.benchmark ?? 0);
  const Icon = inverted ? AlertTriangle : statusIcons[status];

  return (
    <article data-status={latestValue === null ? undefined : inverted ? "deteriorating" : status}
      className="metric-card group relative flex min-w-0 flex-col rounded-xl border border-zinc-200 bg-white p-4 transition-colors dark:border-zinc-800 dark:bg-zinc-950">
      <h3 className="pr-9 text-sm font-semibold leading-5">{config.name}</h3>
      <div className="mt-auto pt-3">
        <p className="text-2xl font-medium tabular-nums">
          {metricValue(summary, latestValue)}
          <span className="text-xs font-normal"> {valueBasis(summary)}</span>
        </p>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
          {latestDate ? formatSpecificDate(latestDate) : "No observations"}
        </p>
        {changePeriod !== null && (
          <p className="mt-2 text-xs tabular-nums">
            {metricValue(summary, changePeriod, true)} since {formatSpecificDate(priorDate)}
          </p>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800">
        {latestValue !== null && (
          <span className="status-label flex items-center gap-1.5 capitalize">
            <Icon size={15} /> {inverted ? "Inverted" : status}
          </span>
        )}
        <button type="button" aria-haspopup="dialog" aria-label={`View history for ${config.name}`}
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            onClick();
          }}
          className="action-link flex cursor-pointer items-center gap-1 font-semibold text-blue-700 after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-blue-500 dark:text-blue-400">
          View history <ArrowRight size={14} />
        </button>
      </div>
      <button type="button" aria-pressed={isPinned} aria-label={`Pin ${config.name} to watchlist`}
        title={isPinned ? "Remove from watchlist" : "Pin to watchlist"} onClick={onTogglePin}
        className={cn("absolute right-1.5 top-1.5 grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800",
          isPinned ? "text-blue-700 dark:text-blue-400" : "text-zinc-500 dark:text-zinc-400")}>
        <Pin size={17} className={isPinned ? "fill-current" : ""} />
      </button>
    </article>
  );
}

export function MetricHistory({ metric, onClose }: { metric: MetricSummary; onClose: () => void }) {
  const { config, latestValue, latestDate, priorValue, priorDate, changePeriod, changePeriodPercent, changeYoY } = metric;
  return (
    <ModalDialog onDismiss={onClose} aria-labelledby="history-title"
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-3xl flex-col overflow-hidden open:flex rounded-2xl bg-white text-zinc-900 shadow-xl backdrop:bg-black/50 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-zinc-200 bg-inherit p-4 dark:border-zinc-800">
        <div>
          <h2 id="history-title" className="font-semibold sm:text-lg">{config.name}</h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            {metric.seriesId} · {config.frequency} · {config.units} {valueBasis(metric)} {metric.gdpEstimateType}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close history"
          className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800">
          <X size={20} />
        </button>
      </div>
      <div className="space-y-4 overflow-y-auto p-4 sm:p-6">
        <p className="text-sm">
          <strong className="mr-2 text-xl">{metricValue(metric, latestValue)}</strong>
          {formatSpecificDate(latestDate)}
        </p>
        <TimeSeriesChart data={metric.history} config={config} height={240} showTitle={false} className="border-0 p-0 shadow-none" />
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div><dt>Prior value</dt><dd className="font-semibold">{metricValue(metric, priorValue)}</dd><dd className="text-xs">{formatSpecificDate(priorDate)}</dd></div>
          <div><dt>Period change</dt><dd className="font-semibold">{metricValue(metric, changePeriod, true)}</dd></div>
          <div><dt>Relative change</dt><dd className="font-semibold">{comparison(changePeriodPercent)}</dd></div>
          <div><dt>Year over year</dt><dd className="font-semibold">{comparison(changeYoY)}</dd></div>
        </dl>
        <p className="text-sm">{metric.interpretation}</p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{config.description}</p>
      </div>
    </ModalDialog>
  );
}
