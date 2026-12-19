import { Activity, BriefcaseBusiness, ChartNoAxesCombined, ChevronDown, Flame, Landmark, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { CATEGORY_PANEL_CONFIG } from "@/config/fred-series";
import type { MacroCategory, MetricSummary, PanelData } from "@/types/macro";
import { metricValue } from "@/components/ui/MetricCard";

const previews = {
  growth: { icon: ChartNoAxesCombined, id: "RSAFS", label: "Retail sales YoY" },
  inflation: { icon: Flame, id: "CPIAUCSL", label: "CPI YoY" },
  labor: { icon: BriefcaseBusiness, id: "UNRATE", label: "Unemployment" },
  policy: { icon: Landmark, id: "DFF", label: "Fed funds rate" },
  financial_conditions: { icon: Activity, id: "VIXCLS", label: "VIX" },
};
const signals = { improving: TrendingUp, stable: Minus, deteriorating: TrendingDown };

function Sparkline({ metric }: { metric: MetricSummary }) {
  const values = metric.sparkline.map(point => point.value);
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const path = values.map((value, i) => {
    const x = 110 * i / (values.length - 1);
    const y = range ? 28 - 24 * (value - min) / range : 16;
    return `${i ? "L" : "M"}${x} ${y}`;
  }).join(" ");
  const gradient = `spark-${metric.seriesId}`;
  return (
    <svg className="spark" viewBox="-2 0 114 36" role="img" aria-label={`${metric.name}, last ${values.length} observations`}>
      <defs>
        <linearGradient id={gradient} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} V36 H0Z`} fill={`url(#${gradient})`} />
      <path d={path} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function CategorySummary({ category, panel }: { category: MacroCategory; panel?: PanelData }) {
  const { icon: Icon, id, label } = previews[category];
  const metric = panel?.metrics.find(item => item.seriesId === id && item.latestValue !== null);
  const status = panel?.metrics.length ? panel.overallStatus : undefined;
  const Signal = status ? signals[status] : Minus;
  return (
    <summary className="category-row" data-status={status}>
      <span className="category-icon"><Icon size={19} /></span>
      <h3 className="flex-1 text-sm font-medium">{CATEGORY_PANEL_CONFIG[category].title.replace(/^\d+\. /, "")}</h3>
      <div className="hidden items-center gap-4 lg:flex" title={metric?.name}>
        {metric && (
          <>
            <div className="w-28 text-right">
              <p className="text-xs text-zinc-600 dark:text-zinc-400">{label}</p>
              <p className="tabular-nums text-base font-medium">{metricValue(metric, metric.latestValue)}</p>
            </div>
            <div className="w-24 xl:w-28"><Sparkline metric={metric} /></div>
          </>
        )}
      </div>
      <div className="flex justify-end sm:w-36">
        <span className="category-status status-label">
          <Signal size={14} /> {status ?? "Unavailable"}
        </span>
      </div>
      <ChevronDown size={17} className="chevron shrink-0 text-zinc-500 dark:text-zinc-400" />
    </summary>
  );
}
