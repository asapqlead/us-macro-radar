"use client";

import React from "react";
import useSWR, { type SWRConfiguration } from "swr";
import type { ApiResponse } from "@/types/macro";

async function fetchReport<T>(url: string): Promise<ApiResponse<T>> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Request failed");
  if (response.status === 204) return { success: true };
  const result: ApiResponse<T> = await response.json();
  if (!result?.success) throw new Error("Report unavailable");
  return result;
}

export function useReport<T extends { lastUpdated: string }>(
  url: string,
  label: string,
  options?: SWRConfiguration<ApiResponse<T>>,
) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<ApiResponse<T>>(
    url, fetchReport<T>, options
  );
  const report = data?.data?.lastUpdated ? data.data : undefined;
  const timestamp = report?.lastUpdated ?? data?.metadata?.timestamp;
  const refresh = () => mutate();
  const header = {
    isMock: data?.metadata?.isMock,
    lastUpdated: timestamp,
    isLoading: isLoading && !error,
    isRefreshing: isValidating,
    onRefresh: refresh,
  };

  let feedback = null;
  if (error) {
    feedback = (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
        <p>
          Couldn’t {report ? "refresh" : "load"} {label}.
          {report && (
            <> Showing data from <time dateTime={report.lastUpdated}>
              {new Date(report.lastUpdated).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
            </time>.</>
          )}
        </p>
        <button type="button" onClick={refresh} disabled={isValidating}
          className="rounded-lg border border-current px-4 py-2 font-medium disabled:opacity-60">
          {isValidating ? "Retrying…" : "Retry"}
        </button>
      </div>
    );
  } else if (!report) {
    feedback = (
      <p role="status" className="rounded-xl border border-zinc-200 p-5 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
        {isLoading ? `Loading ${label}…` : `No data available for ${label}.`}
      </p>
    );
  }
  return { report, header, feedback };
}
