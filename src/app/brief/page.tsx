"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, FileText, History, Layers, Printer, ShieldAlert, Target } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { ReleaseScenarios } from "@/components/macro/ReleaseScenarios";
import { useReport } from "@/components/ui/useReport";
import type { CalendarEvent, WeeklyBrief } from "@/types/macro";
import { cn, formatCalendarEventDateTime } from "@/lib/utils";

const panel = "panel space-y-4 p-5";
const link = "action-link inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline dark:text-blue-400 print:hidden";

function BriefRelease({ event }: { event: CalendarEvent }) {
  const [open, setOpen] = useState(false);
  const date = formatCalendarEventDateTime(event.releaseDate, event.releaseTime);
  return (
    <article className="space-y-3 border-t border-zinc-200 pt-4 dark:border-zinc-800 print:break-inside-avoid">
      <div className="space-y-1 print:break-after-avoid">
        <h3 className="font-semibold">{event.title}</h3>
        <p className="text-sm tabular-nums">{date.specificDate} · {date.timeString}</p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Consensus {event.consensus} · Previous {event.previous}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <button type="button" aria-expanded={open} aria-controls={`release-${event.id}`}
          aria-label={`Scenarios for ${event.title}`} onClick={() => setOpen(!open)}
          className="flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium dark:border-zinc-700">
          Scenarios <ChevronDown size={15} className={open ? "rotate-180" : ""} />
        </button>
        <Link className={link} href={{ pathname: "/calendar", query: { event: event.id, date: event.releaseDate } }}>
          View in calendar <ArrowRight size={15} />
        </Link>
      </div>
      <div id={`release-${event.id}`} className={cn(!open && "hidden", "print:block")}>
        <ReleaseScenarios event={event} />
      </div>
    </article>
  );
}

function Notes({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
      {items.map(item => <li key={item}>{item}</li>)}
    </ul>
  );
}

export default function WeeklyBriefPage() {
  const { report: brief, header, feedback } = useReport<WeeklyBrief>("/api/brief", "the weekly brief");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header {...header} sampleLabel="Sample brief" />
      <main className="weekly-brief mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="report-heading"><FileText /> Weekly brief</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{brief && `${brief.weekOf} · `}Sample research brief</p>
          </div>
          <button type="button" disabled={!brief} onClick={() => window.print()}
            className="flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium dark:border-zinc-700 print:hidden">
            <Printer size={16} /> Print / PDF
          </button>
        </div>
        {feedback}
        {brief && (
          <>
            <section className="report-intro space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/25">
              <h2 className="text-lg font-semibold"><Target size={18} /> Bottom line</h2>
              <p className="leading-relaxed">{brief.conclusion}</p>
              <p className="text-sm leading-relaxed"><strong>{brief.macroRegime.title}. </strong>{brief.macroRegime.assessment}</p>
              <Link className={link} href="/regime">Market regime <ArrowRight size={15} /></Link>
            </section>
            <section className={panel}>
              <h2 className="text-lg font-semibold"><CalendarDays size={18} /> This week</h2>
              {brief.whatMattersThisWeek.map(item => (
                <article key={item.theme} className="space-y-1 print:break-inside-avoid">
                  <h3 className="font-semibold">{item.theme}</h3>
                  <p className="text-sm text-blue-700 dark:text-blue-400">{item.keyDriver}</p>
                  <Notes items={item.bulletPoints} />
                </article>
              ))}
            </section>
            <section className={panel}>
              <h2 className="text-lg font-semibold"><ShieldAlert size={18} /> Risks</h2>
              <Notes items={brief.keyRisks} />
            </section>
            <section className={panel}>
              <div className="flex flex-wrap items-center justify-between gap-2 print:break-after-avoid">
                <h2 className="text-lg font-semibold">Sample calendar releases</h2>
                <Link className={link} href="/calendar">Full calendar <ArrowRight size={15} /></Link>
              </div>
              {brief.topUpcomingReleases.map(event => <BriefRelease key={event.id} event={event} />)}
            </section>
            <section className={panel}>
              <h2 className="text-lg font-semibold"><Layers size={18} /> Market scenarios</h2>
              {(["baseCase", "bullishCase", "bearishCase"] as const).map(key => {
                const scenario = brief.marketScenarios[key];
                const labels = { baseCase: "Base case", bullishCase: "Bullish case", bearishCase: "Bearish case" };
                return (
                  <article key={key} className="space-y-1 text-sm leading-relaxed print:break-inside-avoid">
                    <h3 className="font-semibold">{labels[key]} · {scenario.probability}%</h3>
                    <p>{scenario.thesis}</p>
                    <p className="text-zinc-600 dark:text-zinc-400">{scenario.allocationTip}</p>
                  </article>
                );
              })}
            </section>
            <section className={panel}>
              <h2 className="text-lg font-semibold"><History size={18} /> Last week</h2>
              {brief.whatHappenedLastWeek.map(item => (
                <article key={item.title} className="space-y-1 print:break-inside-avoid">
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">{item.impact}</p>
                  <Notes items={item.bulletPoints} />
                </article>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
