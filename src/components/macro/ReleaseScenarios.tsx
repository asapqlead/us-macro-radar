import React from "react";
import type { CalendarEvent } from "@/types/macro";

export function ReleaseScenarios({ event }: { event: CalendarEvent }) {
  const cases = [
    { title: "Base case", details: event.baseScenario },
    { title: "Bullish case", details: event.bullishScenario },
    { title: "Bearish case", details: event.bearishScenario },
  ];
  return (
    <div className="grid gap-4 xl:grid-cols-3 print:block">
      {cases.map(({ title, details }) => (
        <section key={title} className="space-y-2 rounded-lg bg-zinc-50 p-4 text-sm leading-relaxed dark:bg-zinc-900 print:break-inside-avoid print:p-2">
          <h4 className="font-semibold text-blue-700 dark:text-blue-400">{title}</h4>
          <p className="font-medium">{details.outcome}</p>
          <dl className="space-y-1 text-zinc-700 dark:text-zinc-300">
            {Object.entries({ "Fed policy": details.fedPolicy, Yields: details.yields, Equities: details.equities, Dollar: details.dollar }).map(([label, text]) => (
              <div key={label} className="print:grid print:grid-cols-[6rem_1fr]">
                <dt className="font-semibold">{label}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
