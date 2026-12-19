"use client";

import React from "react";
import { useReport } from "@/components/ui/useReport";
import {
  AlertTriangle,
  CheckCircle2,
  ChartNoAxesColumn,
  ChevronDown,
  Radio,
  FileCheck2,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import type { RegimeSupportingIndicator, RegimeClassification } from "@/types/macro";
import { cn } from "@/lib/utils";

function Evidence({ signals, supporting }: { signals: RegimeSupportingIndicator[]; supporting: boolean }) {
  const Icon = supporting ? CheckCircle2 : AlertTriangle;
  const [lead, ...others] = signals;
  const label = supporting ? "Supporting evidence" : "What to watch";

  return (
    <div className="space-y-3">
      <h2 className="flex items-center gap-2 font-semibold">
        <Icon size={17} className={supporting ? "text-emerald-600 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"} />
        {label}
      </h2>
      {lead ? <Signal item={lead} /> : <p className="text-sm">No {supporting ? "supporting" : "contradictory"} observations available.</p>}
      {others.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-medium text-blue-700 dark:text-blue-400">
            {others.length} more {others.length === 1 ? "signal" : "signals"}
          </summary>
          {others.map(item => <Signal key={item.seriesId} item={item} />)}
        </details>
      )}
    </div>
  );
}

function Signal({ item }: { item: RegimeSupportingIndicator }) {
  return (
    <div className="mt-2 space-y-1 text-sm">
      <p className="font-medium">{item.name} · <strong>{item.latestValue}</strong></p>
      <p className="leading-relaxed text-zinc-600 dark:text-zinc-400">{item.detail}</p>
    </div>
  );
}

export default function RegimePage() {
  const { report: regime, header, feedback } = useReport<RegimeClassification>(
    "/api/regime", "the market regime"
  );

  const quadrants = [
    {
      id: "goldilocks",
      title: "Goldilocks",
      growth: "Stable / Trend Growth",
      inflation: "Falling Inflation",
      desc: "Accommodative policy, expanding multiples, optimal for equities & high yield.",
      color: "border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/10 dark:text-emerald-400",
      activeColor: "ring-2 ring-emerald-500 bg-emerald-100/80 dark:bg-emerald-950/30 shadow-xs",
    },
    {
      id: "reflation",
      title: "Reflation",
      growth: "Strong / Accelerating Growth",
      inflation: "Rising Inflation",
      desc: "Commodities & cyclicals lead; yields push higher; bond prices fall.",
      color: "border-blue-200 bg-blue-50/70 text-blue-800 dark:border-blue-500/30 dark:bg-blue-950/10 dark:text-blue-400",
      activeColor: "ring-2 ring-blue-500 bg-blue-100/80 dark:bg-blue-950/30 shadow-xs",
    },
    {
      id: "disinflationary_slowdown",
      title: "Disinflationary Slowdown",
      growth: "Weak / Slowing Growth",
      inflation: "Falling Inflation",
      desc: "Treasuries & duration rally; corporate earnings face downgrades.",
      color: "border-sky-200 bg-sky-50/70 text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/10 dark:text-sky-400",
      activeColor: "ring-2 ring-sky-500 bg-sky-100/80 dark:bg-sky-950/30 shadow-xs",
    },
    {
      id: "stagflation",
      title: "Stagflation",
      growth: "Weak / Contracting Growth",
      inflation: "Rising Inflation",
      desc: "Hostile for 60/40; cash, gold, and real assets outperform.",
      color: "border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/10 dark:text-rose-400",
      activeColor: "ring-2 ring-rose-500 bg-rose-100/80 dark:bg-rose-950/30 shadow-xs",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-blue-600 selection:text-white transition-colors">
      <Header {...header} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {feedback}
        {regime && (
          <>
            <section className="report-intro panel space-y-5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="report-heading"><Radio /> {regime.title}</h1>
                <p className="confidence"><ChartNoAxesColumn size={15} /> Confidence {regime.confidenceScore}% ({regime.confidenceLevel})</p>
              </div>
              <p>Growth is {regime.growthState === "Trend" ? "near its usual pace" : regime.growthState.toLowerCase()} and inflation is {regime.inflationState === "Sticky" ? "proving persistent" : regime.inflationState.toLowerCase()}.</p>
              <div className="grid gap-5 border-t border-zinc-200 pt-5 lg:grid-cols-2 dark:border-zinc-800">
                <Evidence supporting signals={regime.supportingIndicators} />
                <Evidence supporting={false} signals={regime.contradictoryIndicators} />
              </div>
              {regime.checklist.length > 0 && (
                <p className="border-t border-zinc-200 pt-4 text-sm leading-relaxed dark:border-zinc-800">
                  <a href="#triggers" className="font-medium text-blue-700 underline dark:text-blue-400">What could change the assessment?</a>
                  {" "}{regime.checklist[0].trigger}
                </p>
              )}
            </section>
            <section className="grid gap-5 text-sm leading-relaxed lg:grid-cols-2">
              <div><h2 className="mb-1 font-semibold">Market outlook</h2><p>{regime.marketAssessment}</p></div>
              <div><h2 className="mb-1 font-semibold">What changed</h2><p>{regime.whatChanged}</p></div>
            </section>
            <details className="group rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
              <summary className="flex cursor-pointer items-center justify-between font-semibold">
                Compare regimes <ChevronDown size={18} className="group-open:rotate-180" />
              </summary>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {quadrants.map((quad) => {
                  const isCurrent = regime.regime === quad.id;
                  return (
                    <div
                      key={quad.id}
                      className={cn(
                        "rounded-xl border p-5 space-y-3 transition-colors",
                        quad.color,
                        isCurrent && quad.activeColor
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-base text-zinc-950 dark:text-white">
                          {quad.title}
                        </h3>
                        {isCurrent && (
                          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider shadow-xs">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-xs space-y-1 font-mono text-zinc-700 dark:text-zinc-300">
                        <p>• {quad.growth}</p>
                        <p>• {quad.inflation}</p>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed pt-1 border-t border-zinc-200/80 dark:border-zinc-800/50">
                        {quad.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </details>

            {/* Asset Class Implications */}
            <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <h2 className="text-base font-bold text-zinc-950 dark:text-white tracking-tight">
                    Asset playbook
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Strategic asset class positioning tailored to the {regime.title || "current macro environment"}.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {regime.assetImplications.map((impl) => {
                  const isBull = impl.stance === "Bullish";
                  const isBear = impl.stance === "Bearish";

                  return (
                    <div
                      key={impl.asset}
                      className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 space-y-2.5 flex flex-col justify-between dark:border-zinc-800 dark:bg-zinc-900/50"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-bold text-sm text-zinc-950 dark:text-white">
                            {impl.asset}
                          </h3>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[11px] font-bold border",
                              isBull
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30"
                                : isBear
                                ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30"
                                : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30"
                            )}
                          >
                            {impl.stance}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {impl.rationale}
                        </p>
                      </div>

                      {impl.topSectors && impl.topSectors.length > 0 && (
                        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px]">
                          <span className="text-zinc-600 dark:text-zinc-400">Favored Sectors:</span>{" "}
                          <span className="text-zinc-800 dark:text-zinc-300 font-medium">
                            {impl.topSectors.join(", ")}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* "What Would Change My View?" Checklist */}
            <section id="triggers" className="scroll-mt-20 rounded-xl border border-zinc-200 bg-white p-6 space-y-4 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                <FileCheck2 className="h-5 w-5" />
                <h2 className="text-base font-bold text-zinc-950 dark:text-white tracking-tight">
                  What could change the assessment?
                </h2>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Explicit empirical triggers that would invalidate the current macro thesis and trigger a regime reclassification.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {regime.checklist.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 space-y-2 dark:border-zinc-800 dark:bg-zinc-900/50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                        Trigger 0{idx + 1}
                      </span>
                      <span className="rounded bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-transparent px-2 py-0.5 text-[10px] capitalize">
                        Likelihood: {item.likelihood}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-zinc-900 dark:text-white">
                      {item.trigger}
                    </h4>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.description}
                    </p>
                    <div className="text-[11px] text-zinc-600 dark:text-zinc-400 pt-1">
                      Reclassifies to:{" "}
                      <strong className="text-zinc-800 dark:text-zinc-300 capitalize">
                        {item.impactRegime.replace("_", " ")}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
